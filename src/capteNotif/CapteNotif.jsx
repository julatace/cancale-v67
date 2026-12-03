// ── « L'EXTENSION A CAPTÉ » : LE TOAST DE L'APP (14 nov., extension 5.377) ─────────
// Monté une fois par la coque (App.jsx, à côté de `ConfortCoque`). Il écoute `vrm:ext`
// (les événements de l'extension, relayés par bridge.js) et `vrm:capte-direct` (le journal
// relu par ./FeuilleArrivee.jsx) :
//   · jamais par-dessus une feuille ouverte (il attend qu'elle se ferme), ni par-dessus une
//     saisie (champ, zone de texte : il se cache tant qu'on écrit) ;
//   · il part seul après ~6 s (le temps s'arrête au survol, au focus, déplié, doigt posé) ;
//   · « Voir » (la carte entière) mène à l'élément (`vrm:aller`, le chemin des liens de l'app) ;
//   · réglage coupé (Paramètres, ou la carte du logo) ⇒ rien.
// (3 déc., popups-beaux — Julien : « les pop-up quand on reçoit des nouveaux messages ou des nouvelles ventes qui
// sont captés c'est vraiment dégueulasse, c'est atroce ») Une notification d'iOS :
//   · chaque nouveauté est une CARTE (./CarteCapte.jsx) : miniature de la paire (photo PAR IDENTITÉ, ./details.js),
//     titre, « Vendu · 80 € » en gros, compte · site · heure en petit ; une identité inconnue des copies ⇒ la carte dit
//     l'essentiel sans (jamais inventé) ; une extension qui n'envoie que des nombres ⇒ une carte « 2 nouvelles ventes » ;
//   · il arrive PAR LE HAUT sur un ressort doux (transform seulement ; mouvement réduit ⇒ fondu) ;
//   · plusieurs ⇒ empilées (les suivantes dépassent derrière, « +2 »), un toucher les déplie, « Replier » les range ;
//   · glisser vers le haut ou de côté le ferme (vitesse comptée : un geste vif suffit) ; × de 44 px ;
//   · jamais deux fois la même chose : une identité dite ne revient pas (session), un lot ne redit que son reste.
// Le geste reste « Ouvrir » : accepter ou répondre se fait sur l'écran de l'élément (porte `peutAgir`, src/agir/).
import React from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { lotValide, resteADire, noterDit, partiesCapte, ecranCapte, capteCoupe, SORTES_CAPTE } from './regle.js';
import { lienDe, cleEntree } from './arrivee.js';
import { detailPropre, detailsDepuis } from './details.js';
import { ContenuCarte, origineDe } from './CarteCapte.jsx';
import { Glyphe } from '../natif/icones.jsx';
import './capte.css';

const DUREE = 6000;
const SORTIE_MS = 240;
const DETAILS_MAX_MS = 1200;   // ce qui n'est pas lu à temps reste sans photo (jamais plus d'attente devant le toast)
const MAX_CARTES = 20;
const CLE_DIT = 'vrm_capte_dit';
const CLE_IDS = 'vrm_capte_ids';
const RE_ID = /^[\w:.@+-]{1,120}$/;
const lireJson = (k, d) => { try { return JSON.parse(sessionStorage.getItem(k) || 'null') || d; } catch (_) { return d; } };
const ecrireJson = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
const rien = () => () => {};
const aller = (q) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: String(q || '').replace(/^\//, '') })); } catch (_) {} };
const mouvementReduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
// Une saisie en cours : le toast ne se pose jamais dessus.
export function saisieActive(doc = typeof document !== 'undefined' ? document : null) {
  const a = doc && doc.activeElement;
  if (!a || a === doc.body) return false;
  if (a.isContentEditable) return true;
  const tag = String(a.tagName || '').toLowerCase();
  if (tag === 'textarea' || tag === 'select') return true;
  return tag === 'input' && !/^(button|submit|reset|checkbox|radio|range|color|file|image|hidden)$/i.test(String(a.type || 'text'));
}

// Un lot (ce qui reste à dire) ⇒ des cartes : une par identité quand l'extension les donne (5.519, `ids`), le reste en
// UNE carte de nombres (« 2 nouvelles ventes · 1 bordereau »). Pures (exportées pour le banc).
export function cartesDuLot(l, vus) {
  const out = [];
  if (!lotValide(l)) return out;
  const ids = l.ids && typeof l.ids === 'object' ? l.ids : {};
  const reste = {};
  for (const s of SORTES_CAPTE) {
    let r = Number(l.n[s]) || 0; if (!(r > 0)) continue;
    if (!l.relie) {
      for (const id of (Array.isArray(ids[s]) ? ids[s] : []).map(String)) {
        if (r <= 0) break;
        const e = { p: l.p, c: String(l.compte), s, id, t: Number(l.maj || l.at) || Date.now() };
        if (!RE_ID.test(id) || (vus && vus.has(cleEntree(e)))) continue;
        out.push(Object.assign(e, { k: cleEntree(e), nom: l.nom || '' }));
        r--;
      }
    }
    if (r > 0) reste[s] = r;
  }
  if (Object.keys(reste).length) out.push({ k: 'lot:' + l.lot, lot: l.lot, p: l.p, c: String(l.compte), nom: l.nom || '', relie: !!l.relie, n: reste, t: Number(l.maj || l.at) || Date.now() });
  return out;
}
// Ce qu'une carte compte (les attributs `data-capte-{sorte}` du toast).
const comptes = (evts) => { const n = {}; for (const e of evts) { if (e.n) for (const [s, v] of Object.entries(e.n)) n[s] = (n[s] || 0) + v; else n[e.s] = (n[e.s] || 0) + 1; } return n; };

export default function CapteNotif({ feuilleOuverte = () => false, abonnerFeuilles = rien, lireCopie = null }) {
  useLangue();
  const feuille = React.useSyncExternalStore(abonnerFeuilles, feuilleOuverte, () => false);
  const [evts, setEvts] = React.useState([]);          // le plus récent d'abord
  const [ouvert, setOuvert] = React.useState(false);
  const [sortie, setSortie] = React.useState('');
  const [masque, setMasque] = React.useState(false);   // une saisie a pris le focus
  const attenteLot = React.useRef(null);
  const attenteIds = React.useRef([]);
  const pause = React.useRef(false);
  const minuteur = React.useRef(null);
  const dit = React.useRef(lireJson(CLE_DIT, {}));
  const vus = React.useRef(new Set(lireJson(CLE_IDS, [])));
  const racine = React.useRef(null);
  const glisse = React.useRef(null);
  const sansClic = React.useRef(false);
  const ref = React.useRef({}); ref.current = { lireCopie, feuilleOuverte };
  const evtsRef = React.useRef(evts); evtsRef.current = evts;
  const ouvertRef = React.useRef(ouvert); ouvertRef.current = ouvert;

  // (Un élément retiré de la page ne rend pas son « blur » : la pause tombe à la fermeture. Seul le focus au CLAVIER arrête le
  // temps : un toucher ou un clic donne aussi le focus, et la carte touchée disparaît — la pause serait restée posée.)
  const fermer = React.useCallback((raison, sens) => {
    clearTimeout(minuteur.current); pause.current = false;
    if (raison) try { document.documentElement.setAttribute('data-capte-fin', raison); } catch (_) {}
    if (!evtsRef.current.length) return;
    setSortie(mouvementReduit() ? 'fondu' : (sens || 'haut'));
    setTimeout(() => { setEvts([]); setOuvert(false); setSortie(''); const el = racine.current; if (el) el.style.transform = ''; }, SORTIE_MS);
  }, []);
  const minuter = React.useCallback(() => {
    clearTimeout(minuteur.current);
    const debut = Date.now();
    // Déplié, il reste le temps de lire (12 s sans geste), puis se range seul lui aussi.
    minuteur.current = setTimeout(function fin() { if (pause.current || (ouvertRef.current && Date.now() - debut < 2 * DUREE)) { minuteur.current = setTimeout(fin, 800); return; } fermer('seul'); }, DUREE);
  }, [fermer]);

  const montrer = React.useCallback(async () => {
    if (!attenteLot.current && !attenteIds.current.length) return;
    if (ref.current.feuilleOuverte()) return;                                  // l'effet de la feuille le relance
    if (saisieActive()) { setTimeout(montrer, 1500); return; }
    const l = attenteLot.current; attenteLot.current = null;
    const ids = attenteIds.current; attenteIds.current = [];
    let neufs = [];
    if (l) { dit.current = noterDit(dit.current, l); ecrireJson(CLE_DIT, dit.current); neufs = cartesDuLot(l, vus.current); }
    for (const e of ids) if (!vus.current.has(e.k) && !neufs.some((x) => x.k === e.k)) neufs.push(e);
    if (!neufs.length) return;
    // Ce que VRM sait déjà (photo, titre, prix, extrait), par identité — 1,2 s au plus.
    const aLire = neufs.filter((e) => e.id);
    if (aLire.length && typeof ref.current.lireCopie === 'function') {
      let brut = null, m = 0;
      try { brut = await Promise.race([detailsDepuis(aLire, ref.current.lireCopie), new Promise((r) => { m = setTimeout(() => r(null), DETAILS_MAX_MS); })]); } catch (_) { brut = null; }
      clearTimeout(m);
      for (const e of aLire) { const d = detailPropre(brut && brut[e.k]); if (d) e.d = d; }
    }
    for (const e of neufs) if (e.id) vus.current.add(e.k);
    ecrireJson(CLE_IDS, [...vus.current].slice(-300));
    setSortie('');
    setEvts((avant) => {
      const out = [...avant];
      for (const e of neufs.slice().reverse()) {
        const i = out.findIndex((x) => x.k === e.k);
        if (i >= 0 && e.n) {   // le MÊME lot encore affiché : ce qui arrive s'y ajoute
          const ancien = out[i]; const n = Object.assign({}, ancien.n);
          for (const [s, v] of Object.entries(e.n)) n[s] = (Number(n[s]) || 0) + v;
          out.splice(i, 1); out.unshift(Object.assign({}, e, { n, relie: !!(e.relie || ancien.relie) }));
        } else if (i < 0) out.unshift(e);
      }
      return out.slice(0, MAX_CARTES);
    });
    minuter();
  }, [minuter]);

  React.useEffect(() => {
    const prendreLot = (lot) => {
      if (!lotValide(lot) || capteCoupe()) return;
      const reste = resteADire(lot, dit.current);
      if (!reste) return;                       // déjà dit (une fois par lot)
      // Ce qui attend encore (feuille ouverte, saisie) se cumule par lot.
      const a = attenteLot.current;
      attenteLot.current = a && a.lot === reste.lot ? reste : a && a.compte === reste.compte && a.p === reste.p ? Object.assign({}, reste, {
        n: Object.fromEntries([...new Set([...Object.keys(a.n), ...Object.keys(reste.n)])].map((s) => [s, (Number(a.n[s]) || 0) + (Number(reste.n[s]) || 0)])),
        ids: Object.fromEntries(SORTES_CAPTE.map((s) => [s, [...((a.ids || {})[s] || []), ...((reste.ids || {})[s] || [])]])),
      }) : reste;
      // Une rafale (plusieurs lectures rangées à la suite) : un seul toast, un instant après.
      setTimeout(montrer, 600);
    };
    const surEvt = (e) => { const ev = e && e.detail; if (ev && ev.type === 'capte') prendreLot(ev.lot); };
    // (3 déc., capte-en-direct) Ce que l'extension a capté AILLEURS : le journal relu par ./FeuilleArrivee.jsx. Avec ses
    // entrées (identités) ⇒ une carte chacune ; sans (ancienne forme) ⇒ les lots.
    const surDirect = (e) => {
      const d = e && e.detail; if (!d || capteCoupe()) return;
      if (Array.isArray(d.entrees) && d.entrees.length) {
        for (const x of d.entrees) {
          if (!x || !RE_ID.test(String(x.id || '')) || !SORTES_CAPTE.includes(x.s)) continue;
          const k = cleEntree(x);
          if (!vus.current.has(k) && !attenteIds.current.some((y) => y.k === k)) attenteIds.current.push({ k, p: x.p, c: String(x.c), s: x.s, id: String(x.id), t: Number(x.t) || Date.now(), nom: x.nom || '' });
        }
        setTimeout(montrer, 600);
        return;
      }
      for (const l of (Array.isArray(d.lots) ? d.lots : [])) prendreLot(l);
    };
    window.addEventListener('vrm:ext', surEvt);
    window.addEventListener('vrm:capte-direct', surDirect);
    return () => { window.removeEventListener('vrm:ext', surEvt); window.removeEventListener('vrm:capte-direct', surDirect); clearTimeout(minuteur.current); };
  }, [montrer]);
  // Une feuille vient de se fermer : ce qui attendait passe maintenant (s'il n'a pas plus de 2 min).
  React.useEffect(() => {
    if (feuille) { if (evtsRef.current.length) fermer('feuille'); return; }
    const a = attenteLot.current;
    if (a && !(Date.now() - Number(a.maj || a.at || 0) < 120000)) attenteLot.current = null;
    if (attenteLot.current || attenteIds.current.length) setTimeout(montrer, 300);
  }, [feuille]); // eslint-disable-line react-hooks/exhaustive-deps
  // Une saisie prend le focus : le toast se retire de son chemin (et son temps s'arrête) ; il revient quand elle le rend.
  React.useEffect(() => {
    let avant = false;
    const surFocus = () => { const s = saisieActive(); if (s !== avant) { avant = s; setMasque(s); pause.current = s; } };
    const surSortie = () => setTimeout(surFocus, 0);
    document.addEventListener('focusin', surFocus); document.addEventListener('focusout', surSortie);
    return () => { document.removeEventListener('focusin', surFocus); document.removeEventListener('focusout', surSortie); };
  }, []);

  // ── glisser pour fermer (vers le haut ou de côté) ────────────────────────────
  const surBas = (e) => {
    if (e.button > 0 || (e.target && e.target.closest && e.target.closest('[data-capte-fermer],[data-capte-replier]'))) return;
    glisse.current = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, actif: false };
    pause.current = true;
  };
  const surMouv = (e) => {
    const g = glisse.current; const el = racine.current; if (!g || !el || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.actif) {
      if (Math.hypot(dx, dy) < 8) return;
      g.axe = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (ouvertRef.current && g.axe === 'y') { glisse.current = null; pause.current = false; return; }   // déplié : la liste défile
      g.actif = true;
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      el.setAttribute('data-glisse', '');
    }
    // Vers le bas : un frein (on sent le bord, rien ne part) ; vers le haut ou de côté : il suit le doigt.
    const tx = g.axe === 'x' ? dx : 0, ty = g.axe === 'y' ? (dy < 0 ? dy : Math.sqrt(dy) * 3) : 0;
    el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    el.style.opacity = String(g.axe === 'x' ? Math.max(0.3, 1 - Math.abs(dx) / 360) : 1);
    g.dx = dx; g.dy = dy;
  };
  const surHaut = (e) => {
    const g = glisse.current; glisse.current = null; pause.current = false;
    const el = racine.current; if (!g || !el || !g.actif) return;
    el.removeAttribute('data-glisse');
    sansClic.current = true; setTimeout(() => { sansClic.current = false; }, 50);
    const dt = Math.max(1, performance.now() - g.t);
    const v = Math.hypot(g.dx || 0, g.dy || 0) / dt;
    const part = g.axe === 'x' ? (Math.abs(g.dx) > 90 || v > 0.5) : ((g.dy || 0) < -36 || ((g.dy || 0) < -8 && v > 0.3));
    if (part) { fermer('glisse', g.axe === 'x' ? (g.dx > 0 ? 'droite' : 'gauche') : 'haut'); return; }
    el.style.transform = ''; el.style.opacity = '';
  };

  if (!evts.length || feuille) return null;
  const plusieurs = evts.length > 1;
  const ouvrir = (e) => {
    if (sansClic.current) return;
    if (plusieurs && !ouvert) { setOuvert(true); minuter(); return; }
    const q = e.id ? lienDe(e) : ecranCapte({ lot: e.lot, p: e.p, n: e.n || {} });
    fermer('voir'); aller(q);
  };
  const n = comptes(evts);
  const maintenant = Date.now();
  const carte = (e, rang) => {
    const parts = e.n ? partiesCapte({ lot: e.lot, p: e.p, n: e.n, relie: e.relie }, tr) : null;
    const s = e.n ? (parts[0] || {}).s || 'annonces' : e.s;
    const deplier = plusieurs && !ouvert;
    const titre = parts ? parts.map((p) => p.texte).join(' · ') : '';
    return (
      <div key={e.k} className="vrm-capte-carte" data-rang={rang}>
        <button type="button" className="vrm-cc vrm-capte-voir" onClick={() => ouvrir(e)}
          {...(deplier ? { 'data-capte-deplier': '', 'aria-expanded': 'false' } : { 'data-capte-voir': '' })}
          data-capte-sorte={s} data-capte-photo={e.d && e.d.photo ? '1' : '0'} data-capte-cle={e.k}>
          <ContenuCarte s={s} d={e.d} tr={tr} maintenant={maintenant}
            origine={e.relie ? [tr('capte.relie'), e.nom].filter(Boolean).join(' · ') : origineDe(e.p, e.nom)} t={rang === 0 && deplier ? 0 : e.t}
            {...(parts ? { titre, fort: null } : {})}/>
          {rang === 0 && deplier ? <span className="vrm-capte-plus" data-capte-plus={evts.length - 1}>{tr('capte.plus', { n: evts.length - 1 })}</span> : null}
        </button>
      </div>
    );
  };
  const noeud = (
    <div ref={racine} className="vrm-capte" role="status" aria-live="polite" aria-label={tr('capte.titre')}
      {...(sortie ? { 'data-capte-sortie': sortie } : { 'data-capte-toast': evts[0].lot || evts[0].k })}
      data-capte-relie={evts.some((e) => e.relie) ? '1' : '0'} data-ouvert={ouvert ? '1' : undefined} data-pile={plusieurs && !ouvert ? String(Math.min(3, evts.length)) : undefined}
      data-masque={masque ? '1' : undefined} data-n={String(evts.length)}
      {...Object.fromEntries(Object.entries(n).map(([s, v]) => ['data-capte-' + s, String(v)]))}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') pause.current = true; }} onPointerLeave={(e) => { if (e.pointerType === 'mouse' && !glisse.current) pause.current = false; }}
      onPointerDown={surBas} onPointerMove={surMouv} onPointerUp={surHaut} onPointerCancel={surHaut}
      onFocus={(e) => { let clavier = false; try { clavier = e.target.matches(':focus-visible'); } catch (_) {} if (clavier) pause.current = true; }} onBlur={() => { pause.current = false; }}>
      {plusieurs && ouvert ? <div className="vrm-capte-voile" aria-hidden="true" onClick={() => { setOuvert(false); minuter(); }}/> : null}
      {plusieurs && ouvert ? (
        <div className="vrm-capte-tete">
          <span className="vrm-capte-tete-t">{tr('capte.arrivee.entete', { n: evts.length })}</span>
          <button type="button" className="vrm-capte-replier" data-capte-replier="" aria-expanded="true" onClick={() => { pause.current = false; setOuvert(false); minuter(); }}>{tr('capte.replier')}</button>
        </div>
      ) : null}
      <div className="vrm-capte-pile">
        {(ouvert ? evts : evts.slice(0, 1)).map((e, i) => carte(e, i))}
        {plusieurs && !ouvert ? evts.slice(1, 3).map((e, i) => <div key={e.k} className="vrm-capte-dos" data-rang={i + 1} aria-hidden="true"/>) : null}
      </div>
      <button type="button" className="vrm-capte-x" data-capte-fermer="" aria-label={tr('capte.fermer')} onClick={() => fermer('fermer')}><span className="vrm-capte-x-rond"><Glyphe nom="close" taille={13}/></span></button>
    </div>
  );
  return createPortal(noeud, document.body);
}
