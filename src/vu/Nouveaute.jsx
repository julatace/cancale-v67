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
import { CLE_CAPTES_VUS, VU_APRES_MS, ECRAN_DU_GENRE, amorcer, estAmorce, estNouveau, marquerVus, compteEcranListes, compter, versMs, estFort, lireRegistre, nouvellesEntrees } from './nouveaute.js';
import './nouveaute.css';

let outils = null;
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

const relire = () => { if (!outils) return; try { brut = outils.load(CLE_CAPTES_VUS, null); } catch (_) { brut = undefined; } };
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
      if (k === CLE_CAPTES_VUS && e.detail.distant) { relire(); signaler(); }
    });
  } catch (_) { /* rien */ }
}
// Pour les bancs et l'audit : l'état lu (jamais écrit par eux).
export const registreNouveautes = () => brut;

const useTick = () => { const [, maj] = React.useReducer((x) => x + 1, 0); React.useEffect(() => abonner(maj), []); };

// Les nombres du menu (22 déc., nouveau-fin — remplace les nombres figés `vrm_captes_n`) : chaque écran publie la LISTE de ses
// identités ({ id, t }, mémoire de l'appareil, bornée) ; le nombre est RECALCULÉ à chaque changement du registre synchronisé. Vu sur
// l'iPhone ⇒ le nombre baisse aussi sur l'ordinateur, sans rouvrir l'écran ; le registre amorcé, rien d'ancien ne compte.
// Le nombre d'un genre jamais publié est « pas su » (null) — jamais 0 inventé.
const CLE_ITEMS = 'vrm_captes_items';
export const MAX_ITEMS_MENU = 400;   // par genre : les plus récents (un nouveau est forcément récent)
const items = {};
try { const o = JSON.parse(localStorage.getItem(CLE_ITEMS) || '{}'); if (o && typeof o === 'object') for (const [g, l] of Object.entries(o)) if (Array.isArray(l)) items[g] = l.filter((x) => Array.isArray(x) && x.length === 2).map(([id, t]) => ({ id: String(id), t: Number(t) })); } catch (_) { /* rien */ }
try { localStorage.removeItem('vrm_captes_n'); } catch (_) { /* l'ancienne mémoire (nombres figés) */ }
const signature = (l) => l.map((x) => x.id + '@' + x.t).join('|');
const publierItems = (genre, liste) => {
  const l = liste.filter((x) => Number.isFinite(x.t)).sort((a, b) => b.t - a.t).slice(0, MAX_ITEMS_MENU);
  if (items[genre] && signature(items[genre]) === signature(l)) return;
  items[genre] = l;
  try { localStorage.setItem(CLE_ITEMS, JSON.stringify(Object.fromEntries(Object.entries(items).map(([g, x]) => [g, x.map((y) => [y.id, y.t])])))); } catch (_) { /* rien */ }
  signaler();
};
// Les nombres par genre, recalculés sur le registre du moment (null = genre jamais publié, ou nuage pas lu).
export function comptesParGenre() {
  const out = {};
  if (brut == null) return out;
  for (const [g, l] of Object.entries(items)) out[g] = compter(brut, g, l);
  return out;
}
export function useCompteNouveaux(ecran) { useTick(); return compteEcranListes(brut, items, ecran); }

const normaliser = (items) => (Array.isArray(items) ? items.map((x) => (x ? { id: x.id == null ? '' : String(x.id), t: versMs(x.t) } : null)).filter((x) => x && x.id) : null);

export function useNouveautes(genre, items) {
  useTick();
  const liste = React.useMemo(() => normaliser(items), [items]);
  React.useEffect(() => { if (brut !== undefined && !estAmorce(brut, genre)) ecrire(amorcer(brut, genre)); });
  const ns = new Set();
  if (liste && brut != null) for (const x of liste) if (estNouveau(brut, genre, x.id, x.t)) ns.add(x.id);
  const n = liste && brut != null ? ns.size : null;
  const sig = liste ? signature(liste) : null;
  React.useEffect(() => { if (liste) publierItems(genre, liste); }, [genre, sig]);   // eslint-disable-line react-hooks/exhaustive-deps
  return { nouveaux: ns, n, estNouveau: (id) => ns.has(String(id)) };
}

export function marquerOuvert(genre, id, t) {
  const tm = versMs(t);
  if (brut == null || tm == null || id == null) return;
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

export function MarqueNouveau({ genre, id, t, forte, hote, className = '', aussi = null }) {
  useTick();
  const tm = versMs(t);
  const sid = id == null ? '' : String(id);
  // (22 déc., nouveau-fin) `aussi` : d'autres identités de la MÊME rangée (la vente et son bordereau) — UNE marque, un seul point.
  const entrees = [{ genre, id: sid, t: tm }, ...(Array.isArray(aussi) ? aussi : [])].filter((e) => e && e.genre && e.id != null && String(e.id) !== '').map((e) => ({ genre: e.genre, id: String(e.id), t: versMs(e.t) }));
  const neuves = brut != null ? nouvellesEntrees(brut, entrees) : [];
  const neuf = neuves.length > 0;
  const cleEntrees = entrees.map((e) => e.genre + ':' + e.id + '@' + e.t).join('|');
  const genreVu = neuf ? neuves[0].genre : genre;
  // allumée : 'oui' (nouvelle) → 'vu' (notée vue, s'efface en fondu) → 'non'
  const [phase, setPhase] = React.useState(neuf ? 'oui' : 'non');
  React.useEffect(() => { if (neuf && phase === 'non') setPhase('oui'); }, [neuf]);   // eslint-disable-line react-hooks/exhaustive-deps
  const ref = React.useRef(null);
  const fort = forte == null ? (neuf ? neuves.some((e) => estFort(e.genre)) : estFort(genre)) : !!forte;
  const noterVu = () => { if (brut == null) return; for (const e of entrees) { const r = marquerVus(brut, e.genre, [{ id: e.id, t: e.t }]); if (r) ecrire(r); } };
  // La rangée hôte se teinte (sans toucher au style de l'écran) : un attribut, la feuille partagée fait le reste.
  React.useEffect(() => {
    const el = ref.current; if (!el || phase === 'non') return undefined;
    const h = hoteDe(el, hote);
    if (!h) return undefined;
    h.setAttribute('data-vrm-nouveau', phase === 'vu' ? 'vu' : (fort ? 'fort' : '1'));
    const toucher = () => noterVu();
    h.addEventListener('click', toucher);
    return () => { h.removeEventListener('click', toucher); h.removeAttribute('data-vrm-nouveau'); };   // remis aussitôt par l'effet suivant (même image)
  }, [phase, fort, hote, cleEntrees]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Vue ≥ 1 s à l'écran (page visible) ⇒ notée ; puis le fondu.
  React.useEffect(() => {
    const el = ref.current; if (!el || phase !== 'oui') return undefined;
    let minuteur = null;
    const arreter = observer(el, (visible) => {
      if (minuteur) { clearTimeout(minuteur); minuteur = null; }
      if (visible && !(typeof document !== 'undefined' && document.hidden)) minuteur = setTimeout(() => { minuteur = null; noterVu(); }, VU_APRES_MS);
    });
    return () => { if (minuteur) clearTimeout(minuteur); arreter(); };
  }, [phase, cleEntrees]);   // eslint-disable-line react-hooks/exhaustive-deps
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
      data-nouveau={genreVu} data-nouveau-id={neuf ? neuves[0].id : sid} data-nouveau-phase={phase}>
      <span className="vrm-nouveau-diode" aria-hidden="true"/><span className="vrm-nouveau-mot">{tr('vu.nouveau')}</span>
    </span>
  );
}

// La diode du menu : le nombre de nouveautés d'une entrée (jamais le même nombre que le badge « à faire » posé à côté).
export function DiodeNouveaux({ ecran, dejaN = null, place = '' }) {
  const n = useCompteNouveaux(ecran);
  if (!(n > 0)) return null;
  const nombre = n === dejaN ? null : (n > 99 ? '99+' : String(n));
  return <><span className={'vrm-nav-nouveaux' + (place ? ' vrm-nav-nouveaux-' + place : '')} data-nav-nouveaux={ecran} data-n={String(n)} aria-hidden="true">
    <span className="vrm-nouveau-diode"/>{nombre}</span><span className="vrm-sr-seul"> · {tr('vu.nouveauxN', { n })}</span></>;
}

// Les marques déjà vues, pour un audit qui lit l'état sans rien écrire.
export const _pourBanc = { lireRegistre: () => lireRegistre(brut) };
