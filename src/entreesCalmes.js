// ════════════════════════════════════════════════════════════════════════════
//  LES ENTRÉES CALMES (30 nov., apparition fluide — Julien, sur son iPhone : « ça bug encore, c'est pas fluide, les blocs
//  apparaissent bizarrement »). Récit : docs/passation/2026-11-30-apparition-fluide.md
//
//  Des dizaines d'animations d'ENTRÉE ont été écrites écran par écran (les tuiles qui montent en 0,5 s, les rangées en
//  cascade de 45 à 60 ms chacune, la pile de photos qui se dessine, les chiffres qui rebondissent) : à l'ouverture, les
//  blocs arrivaient l'un après l'autre, chacun avec son mouvement, et TOUT se rejouait à chaque retour sur un onglet.
//  UNE règle, ici, pour toutes (aucune feuille de style d'écran n'est réécrite) :
//    · une animation d'entrée qui part TOUTE SEULE dans l'écran (`.vrm-main`) — pas en réponse à un geste — devient UN
//      fondu court identique : 150 ms, opacité seule, sans délai de cascade (les blocs d'un même rendu arrivent ENSEMBLE) ;
//    · sur un écran DÉJÀ VU dans cette page (retour sur un onglet), elle est finie d'emblée : l'écran réapparaît tel quel ;
//    · mouvement réduit : finie d'emblée, toujours ;
//    · intactes : les animations infinies (roues, squelettes), les SORTIES (ce qui disparaît), et tout ce qui répond à un
//      geste (un toucher dans les 700 dernières millisecondes : coche, secousse « non », confirmation) — et les feuilles,
//      hors de `.vrm-main`.
//  Comment : à chaque image où l'écran a changé (un observateur de mutations, une image au plus), les animations CSS
//  en cours (`document.getAnimations()`) sont relues une fois chacune. Rien d'autre ne change : ni le contenu, ni l'ordre,
//  ni la place (une animation de transform devient un fondu sur place).
// ════════════════════════════════════════════════════════════════════════════
let installe = false;
const vues = new WeakSet();
const ecransVus = new Set();
let dernierGeste = 0;
let revuJusqua = 0;
let ecranCourant = '';

export const DUREE_FONDU_MS = 150;
const FENETRE_GESTE_MS = 700;
const FENETRE_REVU_MS = 1500;

const opaciteDe = (k) => { const v = k && k.opacity; if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
const transformDe = (k) => { const v = k && k.transform; return v && v !== 'none' ? String(v) : ''; };
// Une ENTRÉE : la première image est transparente ou déplacée, la dernière est visible et à sa place.
export function estEntree(images) {
  if (!Array.isArray(images) || images.length < 2) return false;
  const a = images[0], z = images[images.length - 1];
  const oa = opaciteDe(a), oz = opaciteDe(z);
  if (oz != null && oz < 0.99) return false;                      // une sortie (ou un clignement) : intacte
  const part = (oa != null && oa < 0.99) || !!transformDe(a);
  if (!part) return false;
  return !transformDe(z) || /^(matrix\(1, 0, 0, 1, 0, 0\)|translate[XY3d]*\(0(px)?(, 0(px)?)*\)|scale\(1\)|none)$/i.test(transformDe(z));
}

function reduit() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return false; } }

function traiter(de = null) {
  let liste = [];
  try { liste = de ? (de.getAnimations ? de.getAnimations() : []) : document.getAnimations ? document.getAnimations() : []; } catch (_) { return; }
  const maintenant = Date.now();
  const geste = maintenant - dernierGeste < FENETRE_GESTE_MS;
  for (const a of liste) {
    if (vues.has(a)) continue;
    vues.add(a);
    try {
      if (!a.animationName) continue;                                         // une animation CSS seulement
      const eff = a.effect; const el = eff && eff.target;
      if (!el || !el.closest || !el.closest('.vrm-main') || el.closest('[role="dialog"], [data-copie-ecran]')) continue;
      const t = eff.getComputedTiming ? eff.getComputedTiming() : null;
      if (!t || !Number.isFinite(t.iterations) || t.iterations > 1) continue; // roues, squelettes, clignotements
      if (geste) continue;                                                    // la réponse à un geste : intacte
      if (!estEntree(eff.getKeyframes ? eff.getKeyframes() : [])) continue;
      if (maintenant < revuJusqua || reduit()) { a.finish(); continue; }
      try {
        eff.setKeyframes([{ opacity: 0 }, { opacity: 1 }]);
        eff.updateTiming({ delay: 0, duration: DUREE_FONDU_MS, easing: 'ease-out', fill: 'backwards', iterations: 1 });
        a.currentTime = 0;
      } catch (_) { a.finish(); }
    } catch (_) {}
  }
}

export function installerEntreesCalmes(doc = typeof document !== 'undefined' ? document : null) {
  if (installe || !doc || !doc.addEventListener || !doc.getAnimations) return false;
  installe = true;
  const noterGeste = () => { dernierGeste = Date.now(); };
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) doc.addEventListener(ev, noterGeste, { capture: true, passive: true });
  let image = 0, dernierAjout = 0;
  const bientot = () => { if (image) return; try { image = requestAnimationFrame(() => { image = 0; traiter(); }); } catch (_) { traiter(); } };
  // L'écran montré (`.vrm-main[data-ecran]`) : un retour sur un écran déjà vu ouvre la fenêtre « tel quel ».
  const lireEcran = () => {
    try {
      const m = doc.querySelector('.vrm-main'); const e = (m && m.getAttribute('data-ecran')) || '';
      if (e && e !== ecranCourant) { ecranCourant = e; if (ecransVus.has(e)) revuJusqua = Date.now() + FENETRE_REVU_MS; ecransVus.add(e); }
    } catch (_) {}
  };
  try {
    new MutationObserver((ms) => {
      for (const m of ms) if (m.type === 'attributes' && m.attributeName === 'data-ecran') { lireEcran(); break; }
      // (27 déc., vitesse) `getAnimations` recalcule les styles de toute la page : 1,5 s à l'ouverture, une fois par image. Un ajout la
      // demande au plus toutes les 0,6 s ; une animation qui COMMENCE (`animationstart`, plus bas) reste lue aussitôt.
      const t = Date.now(); if (t - dernierAjout < 600) return; dernierAjout = t; bientot();
    }).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-ecran', 'class'] });
  } catch (_) {}
  // Une animation posée par une classe (sans nœud ajouté) part aussi à `animationstart` (après son délai) : relue là.
  doc.addEventListener('animationstart', (e) => traiter(e.target), true);   // (27 déc., vitesse) SON élément seulement, jamais toute la page
  lireEcran();
  return true;
}
