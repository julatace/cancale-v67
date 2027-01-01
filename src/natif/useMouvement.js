// Les crochets React du mouvement des écrans (5 déc., lot animations) — règles : src/natif/mouvement.js.
import React from 'react';
import { blocsDeLEcran, animerEntree, animerRangees, ECRANS_RANGEES, SEL_RANGEES, mouvementCoupe, ECRANS_SANS_ENTREE, valeurIntermediaire, doitCompter, COMPTE_MS, REVELATION_MS } from './mouvement.js';

// L'ENTRÉE D'UN ÉCRAN : à chaque changement d'onglet (sauf Ma journée et Messages), les blocs qui arrivent dans les
// 400 premières ms entrent en cascade. Un bloc déjà animé ne rejoue pas ; un contenu qui arrive plus tard (une lecture)
// s'affiche tel quel — jamais retenu.
export function useEntreeEcran(tab, racineId = 'vrm-contenu') {
  const premier = React.useRef(true);
  React.useEffect(() => {
    if (premier.current) { premier.current = false; return undefined; }   // le lancement a SA révélation
    // Un bloc resté monté d'un écran à l'autre perd sa marque d'entrée : seule l'entrée de CET écran est dite.
    try { const r0 = document.getElementById(racineId); if (r0) r0.querySelectorAll('[data-vrm-entree]').forEach((el) => el.removeAttribute('data-vrm-entree')); } catch (_) {}
    if (ECRANS_SANS_ENTREE.includes(String(tab)) || mouvementCoupe()) return undefined;
    let fini = false, rang = 0, nRangees = 0;
    const vus = new WeakSet();
    const passe = () => {
      if (fini) return;
      const racine = document.getElementById(racineId);
      // (1er janv., banc attente-fixe) Un écran qui s'ouvre sous sa FORME D'ATTENTE ou sa copie ne monte pas : ses blocs sont déjà à la place de
      // l'écran vrai (c'est leur raison d'être) ; ils descendaient de 10 px puis remontaient (Paramètres 78 → 88 → 78, le titre à 1512).
      if (document.getElementById('vrm-demarrage') || (racine && racine.querySelector('[data-squelette], [data-copie-ecran]'))) { fini = true; return; }
      const h = window.innerHeight || 0;
      // (21 déc., niveau Revolut) Ventes, Annonces : les premières rangées de la liste se posent (8 au plus, une fois chacune).
      if (racine && nRangees < 8 && ECRANS_RANGEES.includes(String(tab))) {
        const rs = [...racine.querySelectorAll(SEL_RANGEES)].filter((el) => { if (vus.has(el) || !el.getClientRects().length) return false; const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < h; }).slice(0, 8 - nRangees);
        rs.forEach((el) => vus.add(el));
        nRangees += animerRangees(rs);
      }
      const blocs = blocsDeLEcran(racine, { dansFenetre: (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < h; } })
        .filter((el) => !vus.has(el));
      if (!blocs.length) return;
      blocs.forEach((el) => vus.add(el));
      // Le rang continue d'un passage à l'autre : la cascade reste dans l'ordre, et s'arrête à 8.
      const decales = blocs.map((el) => el);
      const n = Math.max(0, 8 - rang);
      if (!n) return;
      const pris = decales.slice(0, n);
      // `animerEntree` numérote depuis 0 : on décale par un bloc fictif pour garder le rang global.
      const pad = new Array(rang).fill(null);
      animerEntree([...pad, ...pris]);
      rang += pris.length;
    };
    const raf = requestAnimationFrame(passe);
    const obs = typeof MutationObserver === 'function' ? new MutationObserver(() => requestAnimationFrame(passe)) : null;
    const racine = document.getElementById(racineId);
    if (obs && racine) obs.observe(racine, { childList: true, subtree: true });
    const t = setTimeout(() => { fini = true; if (obs) obs.disconnect(); }, 400);
    return () => { fini = true; cancelAnimationFrame(raf); clearTimeout(t); if (obs) obs.disconnect(); };
  }, [tab, racineId]);
}

// LA RÉVÉLATION AU LANCEMENT : un disque clair grandit depuis le coin haut-gauche sur le fond sombre, puis le voile
// s'efface (dès le départ) — une fois par lancement (pas à chaque onglet), 450 ms, transform et opacité DU VOILE seulement
// (le contenu dessous est là et transparaît dès la première image ; le voile ne capte aucun toucher).
// L'opacité du voile à sa première image (le contenu dessous reste lisible) — banc chargement-stable S3.
export const VOILE_DEPART = 0.45;
let _reveleFaite = false;
export function revelerLancement(doc = typeof document !== 'undefined' ? document : null) {
  if (_reveleFaite || !doc || !doc.body || mouvementCoupe()) { _reveleFaite = true; return false; }
  _reveleFaite = true;
  try {
    const voile = doc.createElement('div');
    voile.className = 'vrm-revele-voile'; voile.setAttribute('aria-hidden', 'true'); voile.setAttribute('data-vrm-revele', '');
    const disque = doc.createElement('div'); disque.className = 'vrm-revele-disque';
    voile.appendChild(disque); doc.body.appendChild(voile);
    const d = Math.hypot(window.innerWidth || 0, window.innerHeight || 0) * 2.1;
    disque.style.width = disque.style.height = d + 'px';
    disque.animate([{ transform: 'translate(-50%, -50%) scale(0)' }, { transform: 'translate(-50%, -50%) scale(1)' }], { duration: REVELATION_MS * 0.7, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' });
    // Le voile s'efface DÈS le départ : le contenu transparaît tout de suite, jamais caché.
    // (10 déc., chargement-stable — Julien : « ça prend du temps au chargement et ça bouge encore ») Mesuré à 390 × CPU ×4 : le voile
    // partait OPAQUE (1) sur une courbe qui accélère, l'écran déjà peint restait caché ~250 ms sous un aplat, puis « réapparaissait »
    // (src/CLAUDE.md : un contenu connu n'attend jamais une animation). Il part maintenant de VOILE_DEPART (le contenu lisible dès la
    // première image) et s'efface en décélérant, en REVELATION_MS / 2. Le disque, lui, est inchangé.
    const a = voile.animate([{ opacity: VOILE_DEPART }, { opacity: 0 }], { duration: REVELATION_MS * 0.5, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'forwards' });
    a.onfinish = () => { try { voile.remove(); } catch (_) {} };
    setTimeout(() => { try { voile.remove(); } catch (_) {} }, REVELATION_MS + 400);   // filet : jamais un voile qui reste
    return true;
  } catch (_) { return false; }
}

// LE CHIFFRE QUI COMPTE : rend la valeur à AFFICHER. Compte (320 ms) seulement d'une vraie valeur précédente vers la
// nouvelle (même `cle`, mémoire de la session) ; « pas su » (`null`) est rendu tel quel, jamais compté vers 0.
const _derniers = new Map();
export function useValeurQuiCompte(cle, valeur) {
  const reel = Number.isFinite(valeur) ? valeur : null;
  const [vue, setVue] = React.useState(reel == null ? valeur : reel);
  React.useEffect(() => {
    if (reel == null || !cle) { setVue(valeur); return undefined; }
    const avant = _derniers.get(cle);
    _derniers.set(cle, reel);
    if (!doitCompter(avant, reel) || mouvementCoupe()) { setVue(reel); return undefined; }
    let raf = 0; const t0 = performance.now();
    const tic = (t) => { const x = (t - t0) / COMPTE_MS; setVue(x >= 1 ? reel : valeurIntermediaire(avant, reel, x)); if (x < 1) raf = requestAnimationFrame(tic); };
    raf = requestAnimationFrame(tic);
    return () => { cancelAnimationFrame(raf); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle, reel]);
  return reel == null ? valeur : vue;
}
