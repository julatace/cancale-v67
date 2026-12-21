// ── LE MOUVEMENT DES ARRIVÉES (21 déc.) ─────────────────────────────────────────────────────────────────────────────────
// Des ressorts (le même oscillateur amorti que l'île, src/natif/ile.js `ressort`, rendu en CSS `linear()`), jamais une
// courbe linéaire ni le `ease` par défaut ; transform et opacité seulement (les propriétés `translate` / `scale` séparées,
// qui se COMPOSENT avec le `transform` déjà posé par la feuille de style — jamais un saut) ; chaque mouvement d'un élément
// annule le précédent du même nom et repart de la valeur À L'ÉCRAN (interruptible) ; mouvement réduit ⇒ fondus seuls.
import { ressort } from '../natif/ile.js';

export const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
export const reduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
let _lin = null;
const linSait = () => { if (_lin == null) { try { _lin = !!(window.CSS && CSS.supports('transition-timing-function', 'linear(0, 1)')); } catch (_) { _lin = false; } } return _lin; };
// Trois ressorts, tous posés en moins de 600 ms (T = −ln(0,0015) / (z·w)) :
//   vol    — z 0,9 · w 14 ⇒ ≈ 0,52 s, à peine un dépassement (la carte rejoint son onglet sans rebondir) ;
//   entree — z 0,8 · w 18 ⇒ ≈ 0,45 s, un léger dépassement (une carte ou une rangée qui arrive) ;
//   bosse  — z 0,5 · w 24 ⇒ ≈ 0,54 s, la petite bosse de l'icône d'onglet qui reçoit.
const RESSORTS = { vol: [0.9, 14], entree: [0.8, 18], bosse: [0.5, 24] };
const _cache = {};
export function courbe(nom) {
  if (_cache[nom]) return _cache[nom];
  const [z, w] = RESSORTS[nom] || RESSORTS.entree;
  const r = ressort(z, w);
  const d = Math.min(600, Math.round(r.d * 1000));
  _cache[nom] = linSait() ? { easing: r.e, duration: d } : { easing: EASE_OUT, duration: Math.min(320, d) };
  return _cache[nom];
}

// Un mouvement NOMMÉ sur un élément : le précédent du même nom est remplacé (jamais deux qui se battent).
export function bouger(el, nom, images, o = {}) {
  if (!el || typeof el.animate !== 'function') return null;
  try {
    const prec = el.__vrmArrAnims && el.__vrmArrAnims[nom];
    if (prec) prec.cancel();
    const a = el.animate(images, o);
    (el.__vrmArrAnims = el.__vrmArrAnims || {})[nom] = a;
    const fin = () => { if (el.__vrmArrAnims && el.__vrmArrAnims[nom] === a) delete el.__vrmArrAnims[nom]; };
    a.finished.then(fin, fin);
    return a;
  } catch (_) { return null; }
}

// La bosse de l'icône d'un onglet qui reçoit une carte (≈ 0,5 s) ; mouvement réduit ⇒ rien (le nombre suffit).
export function bosse(el) {
  if (!el || reduit()) return null;
  if (el.__vrmArrAnims && el.__vrmArrAnims.bosse) return el.__vrmArrAnims.bosse;   // déjà en route : on la laisse finir (aucun saut)
  const c = courbe('bosse');
  return bouger(el, 'bosse', [{ scale: '1' }, { scale: '1.16', offset: 0.28 }, { scale: '1' }], { duration: c.duration, easing: EASE_OUT });
}

// Le nombre d'un onglet qui DÉFILE (compteur) : l'ancien chiffre monte et s'efface, le nouveau arrive d'en dessous ; d'un
// nombre plus petit à un plus grand, il passe par quelques valeurs intermédiaires (au plus 5, ≈ 45 ms chacune).
// Le nombre lu par les bancs et les lecteurs d'écran est `data-arrivees-n` / `aria-description`, jamais ce texte.
export function poserNombre(sp, txt, n) {
  const avant = sp.__vrmArrN;
  sp.__vrmArrN = n;
  let v = sp.querySelector(':scope > .vrm-arr-n-v');
  if (!v) { sp.textContent = ''; v = document.createElement('span'); v.className = 'vrm-arr-n-v'; sp.appendChild(v); }
  if (sp.__vrmArrTic) { clearTimeout(sp.__vrmArrTic); sp.__vrmArrTic = 0; }
  if (avant === n && v.textContent === txt) return;
  if (reduit() || avant == null || !(n > avant)) {
    v.textContent = txt;
    if (avant == null && !reduit()) { const c = courbe('entree'); bouger(sp, 'entree', [{ scale: '.5', opacity: 0 }, { scale: '1', opacity: 1 }], { duration: c.duration, easing: c.easing }); }
    return;
  }
  const pas = Math.min(5, n - avant);
  const valeurs = Array.from({ length: pas }, (_, i) => Math.round(avant + ((n - avant) * (i + 1)) / pas));
  const ecrire = (i) => {
    const val = valeurs[i]; const t = i === valeurs.length - 1 ? txt : (val > 99 ? '99+' : String(val));
    const ancien = v; ancien.classList.add('vrm-arr-n-sort');
    const neuf = document.createElement('span'); neuf.className = 'vrm-arr-n-v'; neuf.textContent = t;
    sp.appendChild(neuf); v = neuf;
    const dernier = i === valeurs.length - 1;
    const c = dernier ? courbe('entree') : { duration: 120, easing: EASE_OUT };
    const s = bouger(ancien, 'sort', [{ translate: '0 0', opacity: 1 }, { translate: '0 -70%', opacity: 0 }], { duration: Math.min(160, c.duration), easing: EASE_OUT, fill: 'forwards' });
    const retirer = () => { if (ancien.isConnected) ancien.remove(); };
    if (s) s.finished.then(retirer, retirer); else retirer();
    bouger(neuf, 'entre', [{ translate: '0 70%', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: c.duration, easing: c.easing });
    if (!dernier) sp.__vrmArrTic = setTimeout(() => { sp.__vrmArrTic = 0; ecrire(i + 1); }, 45);
  };
  ecrire(0);
}

// « Nouveau » qui apparaît puis se pose : l'étiquette en fondu d'en dessous ; la rangée glisse de 6 px en décalé
// (40 ms par rangée, au plus 8 rangées décalées). Mouvement réduit ⇒ l'étiquette en fondu seul, la rangée ne bouge pas.
export function entreeNouveau(rangee, tag, rang = 0) {
  const r = reduit(); const c = courbe('entree');
  const delai = Math.min(rang, 8) * 40;
  if (tag) bouger(tag, 'entree', r ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, translate: '0 4px' }, { opacity: 1, translate: '0 0' }], { duration: r ? 160 : c.duration, delay: delai + (r ? 0 : 120), easing: r ? EASE_OUT : c.easing, fill: 'backwards' });
  if (rangee && !r) bouger(rangee, 'entree', [{ translate: '0 6px', opacity: 0.55 }, { translate: '0 0', opacity: 1 }], { duration: c.duration, delay: delai, easing: c.easing, fill: 'backwards' });
}
