// ── src/natif/defileChoisi.js — UNE RANGÉE DE PILULES QUI DÉFILE : le choix entier à l'écran, les bords dits (15 déc. 2026) ─────
// Julien, captures iPhone de Ventes (15 déc.) : sous « Annulées », la pilule choisie était coupée au bord droit (« Ar ») ; sous
// « Terminées », la rangée s'arrêtait sur une demi-pilule à gauche ; la rangée des sites cachait la pilule Vestiaire COCHÉE sous le
// fondu (les nombres semblaient faux : « Terminées 2 173 » comptait Vinted + Vestiaire, la pilule Vestiaire ne se voyait pas).
// Module PUR du DOM (aucun React) :
//   · cibleDefile(d, el, marge) : le `scrollLeft` qui montre `el` EN ENTIER, posé sur le DÉBUT d'une pilule (le point d'accroche
//     de la rangée, `scroll-snap-align: start` + `scroll-padding-inline: marge`) — le plus à gauche possible : à gauche, au plus le
//     bout d'une pilule au BORD de l'écran (sous le fondu), jamais une demi-pilule posée dans la gouttière. Déjà posée là ⇒ null.
//   · montrerChoisi(d, el, marge) : l'applique (sans animation : c'est la position de repos, pas un geste).
//   · bordsDefile(d) : 'g' · 'd' · 'gd' · '' — de quel côté il reste à défiler (le fondu se pose de CE côté seulement).
// Gardien : scripts/bancs/ventes-iphone-15dec.cjs (D3, D1).
const visibles = (d) => [...(d && d.children ? d.children : [])].filter((x) => x && x.getClientRects && x.getClientRects().length);

export function cibleDefile(d, el, marge = 0) {
  if (!d || !el) return null;
  const cw = d.clientWidth, max = d.scrollWidth - cw;
  if (!(cw > 0) || max <= 1) return null;
  const base = d.getBoundingClientRect().left - d.scrollLeft;
  const pos = (x) => { const r = x.getBoundingClientRect(); return [r.left - base, r.right - base]; };
  const [g, dr] = pos(el);
  const cur = d.scrollLeft;
  let cible = null;
  for (const k of visibles(d)) {
    const [kg] = pos(k);
    if (kg > g + 1) break;
    const s = Math.max(0, Math.min(max, kg - marge));
    if (dr - s <= cw - marge + 1) { cible = s; break; }
  }
  if (cible == null) cible = Math.max(0, Math.min(max, g - marge));
  // La position de repos est UNE (la même à chaque rendu, quelle que soit la position d'avant) : déjà posée ⇒ rien.
  return Math.abs(Math.round(cible) - cur) <= 1 ? null : Math.round(cible);
}

// Plusieurs pilules cochées (la rangée des sites) : toutes entières si elles tiennent ensemble (la position de la DERNIÈRE, si elle
// garde la première), sinon la première entière.
export function cibleDefileChoix(d, els, marge = 0) {
  const l = (els || []).filter(Boolean);
  if (!d || !l.length) return null;
  const dernier = l[l.length - 1], premier = l[0];
  const cur = d.scrollLeft;
  const c = cibleDefile(d, dernier, marge);
  const s = c == null ? cur : c;
  const base = d.getBoundingClientRect().left - d.scrollLeft;
  const g = premier.getBoundingClientRect().left - base;
  if (g >= s + marge - 1) return c;
  return cibleDefile(d, premier, marge);
}
export function montrerChoix(d, els, marge = 0) {
  const c = cibleDefileChoix(d, els, marge);
  if (c == null) return false;
  try { d.scrollTo({ left: c, behavior: 'instant' }); } catch (_) { d.scrollLeft = c; }
  if (Math.abs(d.scrollLeft - c) > 1) d.scrollLeft = c;
  return true;
}

export function montrerChoisi(d, el, marge = 0) {
  const c = cibleDefile(d, el, marge);
  if (c == null) return false;
  try { d.scrollTo({ left: c, behavior: 'instant' }); } catch (_) { d.scrollLeft = c; }
  if (Math.abs(d.scrollLeft - c) > 1) d.scrollLeft = c;
  return true;
}

export function bordsDefile(d) {
  if (!d) return '';
  const max = d.scrollWidth - d.clientWidth;
  if (max <= 1) return '';
  return (d.scrollLeft > 1 ? 'g' : '') + (d.scrollLeft < max - 1 ? 'd' : '');
}

// Pose `data-defile-bords` sur `d` maintenant, à chaque défilement et à chaque changement de taille ; rend le nettoyage.
export function suivreBords(d) {
  if (!d) return () => {};
  const poser = () => { const b = bordsDefile(d); if (d.getAttribute('data-defile-bords') !== b) d.setAttribute('data-defile-bords', b); };
  poser();
  d.addEventListener('scroll', poser, { passive: true });
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(poser) : null;
  if (ro) ro.observe(d);
  return () => { d.removeEventListener('scroll', poser); if (ro) ro.disconnect(); };
}
