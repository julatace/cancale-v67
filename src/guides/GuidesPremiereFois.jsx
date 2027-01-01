// ── L'HÔTE DES GUIDES « LA PREMIÈRE FOIS » (22 déc.) — la règle : ./premiereFois.js ──
// Monté UNE fois dans la coque (App.jsx). Il regarde l'écran (un MutationObserver,
// relu au plus toutes les 600 ms, seulement tant qu'un guide reste à voir) : dès que le
// VRAI bouton d'un guide pas encore vu apparaît, il laisse l'écran se poser, revérifie,
// puis pose LA bulle de la visite (src/VisiteBulles.jsx, `mode="guide"`) sur ce bouton.
// Aucun écran n'a à l'appeler ; un écran PEUT demander son guide par `guide('cle')`
// (le même chemin, la même règle « une fois »). Jamais pendant une autre visite.
// Ce composant n'importe pas App.jsx (import circulaire ⇒ écran blanc, CLAUDE.md §4.6) :
// il prend load / save / onCloudReady / creeLe / exemple dans ../accueilReste/deps.js.
import React from 'react';
import VisiteBulles from '../VisiteBulles.jsx';
import { OUTILS, useCle } from '../accueilReste/deps.js';
import { tr } from '../i18n/index.js';
import { CLE_GUIDES, GUIDES, lireGuides, guidesActifs, guideAMontrer, prochainGuide, noterGuide, etapesGuide } from './premiereFois.js';

export const EVT_GUIDE = 'vrm:guide';
// Un écran demande son guide (montré seulement s'il n'a jamais été vu).
export function guide(cle) { try { window.dispatchEvent(new CustomEvent(EVT_GUIDE, { detail: { cle } })); } catch (_) {} }

// Visible SANS rien faire défiler (le guetteur ne bouge jamais l'écran) : dans la fenêtre,
// une boîte non nulle, ni caché, ni `inert`, ni transparent.
function visibleIci(sel) {
  let liste = [];
  try { liste = document.querySelectorAll(sel); } catch (_) { return false; }
  for (const el of liste) {
    if (el.closest('[hidden], [inert], [aria-hidden="true"], .vrm-visite')) continue;
    if (el.matches(':disabled, [aria-disabled="true"]')) continue;   // (1er janv.) « Un toucher, VRM publie pour toi » sur un bouton éteint ne serait pas vrai : le guide attend qu'il s'allume
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.right < 0 || r.top > window.innerHeight || r.left > window.innerWidth) continue;
    const cs = window.getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
    return true;
  }
  return false;
}
// Une autre visite ou bulle d'accueil est ouverte : le guide attend.
const autreVisite = () => { try { return !!document.querySelector('.vrm-visite:not([data-visite-mode="guide"]), .pps-visite, .n-ca, .vrm-cr, [data-demo-offre]'); } catch (_) { return false; } };

const lireIci = () => lireGuides(OUTILS.load(CLE_GUIDES, null));
const ctxIci = () => ({ creeLe: OUTILS.creeLe(), exemple: OUTILS.exemple() });

export default function GuidesPremiereFois({ z = 20000, retenu = false }) {
  const brut = useCle(CLE_GUIDES, null);
  const reglage = lireGuides(brut);
  const [enCours, setEnCours] = React.useState(null);   // { cle, etapes, k }
  const actifs = guidesActifs(reglage, ctxIci());
  const resteAVoir = actifs && Object.keys(GUIDES).some((k) => !reglage.vus[k]);

  const ouvrir = React.useCallback((cle) => {
    if (!guideAMontrer(lireIci(), cle, ctxIci()) || autreVisite()) return;
    if (!GUIDES[cle].some((e) => visibleIci(e.cible))) return;
    setEnCours((c) => c || { cle, etapes: etapesGuide(cle, tr), k: Date.now() });
  }, []);

  // Le guetteur : seulement tant qu'un guide reste à voir et que rien ne le retient.
  React.useEffect(() => {
    if (!resteAVoir || retenu || enCours || typeof MutationObserver === 'undefined') return undefined;
    let t = null, pose = null, vivant = true;
    const regarder = () => {
      t = null;
      if (!vivant || autreVisite()) return;
      const cle = prochainGuide(lireIci(), visibleIci, ctxIci());
      if (!cle) return;
      // Laisser l'écran se poser (ses données, une feuille qui monte), puis revérifier.
      clearTimeout(pose);
      pose = setTimeout(() => { if (vivant) ouvrir(cle); }, 700);
    };
    const bientot = () => { if (!t) t = setTimeout(regarder, 600); };
    const mo = new MutationObserver(bientot);
    try { mo.observe(document.body, { childList: true, subtree: true }); } catch (_) {}
    window.addEventListener('scroll', bientot, true);
    window.addEventListener('resize', bientot);
    bientot();
    return () => { vivant = false; mo.disconnect(); clearTimeout(t); clearTimeout(pose); window.removeEventListener('scroll', bientot, true); window.removeEventListener('resize', bientot); };
  }, [resteAVoir, retenu, enCours, ouvrir]);

  // `guide('cle')` : la demande d'un écran.
  React.useEffect(() => {
    const f = (e) => { const cle = e && e.detail && e.detail.cle; if (cle && GUIDES[cle] && !retenu) setTimeout(() => ouvrir(cle), 300); };
    window.addEventListener(EVT_GUIDE, f);
    return () => window.removeEventListener(EVT_GUIDE, f);
  }, [ouvrir, retenu]);

  if (!enCours) return null;
  return <VisiteBulles key={enCours.k} mode="guide" guide={enCours.cle} ecran={'guide-' + enCours.cle} etapes={enCours.etapes} z={z}
    onTerminer={(raison) => {
      const cle = enCours.cle;
      setEnCours(null);
      // « J'ai compris », le bouton montré touché, un toucher ailleurs, Échap : vu, plus jamais. 'rien' : rien noté.
      if (raison !== 'rien') { try { OUTILS.save(CLE_GUIDES, noterGuide(lireIci(), cle, raison)); } catch (_) {} }
    }}/>;
}
