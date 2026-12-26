// ── src/natif/balayage.js — GLISSER UNE RANGÉE, LA RÈGLE (22 déc. 2026, lot finitions-22dec) ─────────────────────────
// Idée lancée par Julien (« lance tout ») : « Gestes à une main sur iPhone — glisser une ligne pour l'action la plus
// courante ». Les rangées natives (src/natif/Rangee.jsx : Ventes, Colis, Achats, réglages…) et les articles d'Annonces
// (RangeeArticle, src/natif/ecrans/AnnoncesCartes.jsx) avaient chacun LEUR glisser, sans le bord d'iOS ni la reprise en
// plein vol. UNE règle, pure (aucun DOM sauf `xVisuel`), exécutée par scripts/audit-balayage-ios.cjs :
//   · BORD : un appui au doigt à moins de 24 px du bord GAUCHE de l'écran appartient au retour arrière d'iOS — jamais
//     au glisser de la rangée (la souris, elle, n'a pas de bord) ;
//   · SENS : décidé après 10 px ; franchement horizontal (|dx| > 1,4 |dy|) ⇒ glisser ; sinon c'est un défilement et la
//     rangée ne bouge plus de tout le geste (`touch-action: pan-y` laisse le défilement au navigateur) ;
//   · REPRISE (interruptible) : un doigt qui reprend une rangée EN PLEIN RESSORT la prend là où elle EST à l'écran
//     (`xVisuel`, la matrice calculée), jamais un saut à 0 ou à « ouverte » ;
//   · RELÂCHER : au-delà de 60 % de la largeur (avec une action « franche ») ⇒ cette action ; un coup de doigt rapide
//     (≥ 0,35 px/ms) ouvre ou referme ; sinon plus de la moitié des actions ⇒ ouverte, sinon fermée — jamais à moitié ;
//     un geste annulé par le système (`pointercancel`) ne déclenche RIEN.
//   · L'action franche est la même fonction que le bouton de la rangée (mêmes garde-fous, même « Annuler », même
//     confirmation) ; scripts/audit-balayage-ios.cjs tient la liste des actions franches et leur risque.
// ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

export const BORD_IOS = 24;       // px : le bord gauche de l'écran est au retour arrière d'iOS
export const AMORCE = 10;         // px avant de décider le sens
export const RAPPORT = 1.4;       // |dx| > 1,4 |dy| ⇒ horizontal
export const VITESSE = 0.35;      // px/ms : un coup sec ouvre ou referme
export const PART_FRANC = 0.6;    // part de la largeur pour l'action franche (glisser jusqu'au bout)

// L'appui peut-il commencer un glisser ? `x` : position dans la fenêtre ; `type` : pointerType.
export function departPermis(x, type) {
  if (type === 'mouse') return true;
  return Number(x) >= BORD_IOS;
}

// Le sens après l'amorce : 'h' (glisser), 'v' (défilement) ou null (trop tôt).
export function sensGeste(dx, dy) {
  const ax = Math.abs(Number(dx) || 0), ay = Math.abs(Number(dy) || 0);
  if (ax < AMORCE && ay < AMORCE) return null;
  return ax > ay * RAPPORT ? 'h' : 'v';
}

// La position où la rangée EST à l'écran (px), même au milieu d'une transition : la matrice calculée.
export function xVisuel(el) {
  try {
    if (!el || typeof getComputedStyle !== 'function') return 0;
    const t = getComputedStyle(el).transform;
    return xDeMatrice(t);
  } catch (_) { return 0; }
}
// « matrix(a, b, c, d, tx, ty) » ou « matrix3d(…, tx, ty, tz, 1) » ⇒ tx ; « none » ⇒ 0.
export function xDeMatrice(t) {
  const s = String(t || '');
  let m = /^matrix\(([^)]+)\)$/.exec(s);
  if (m) { const v = m[1].split(',').map(Number); return Number.isFinite(v[4]) ? v[4] : 0; }
  m = /^matrix3d\(([^)]+)\)$/.exec(s);
  if (m) { const v = m[1].split(',').map(Number); return Number.isFinite(v[12]) ? v[12] : 0; }
  return 0;
}

// La base du geste au moment où il devient un glisser : la position visible MOINS le chemin déjà fait par le doigt,
// pour que la rangée suive le doigt depuis là où elle est (aucun saut).
export const baseReprise = (xVu, dx) => (Number(xVu) || 0) - (Number(dx) || 0);

// Le relâcher : 'franc' | 'ouvrir' | 'fermer'.
//   x : position (≤ 0) · w : largeur des actions · total : largeur de la rangée · v : px/ms (négatif = vers la gauche)
//   franc : une action franche existe · annule : `pointercancel`
export function relache({ x, w, total, v = 0, franc = false, annule = false }) {
  if (annule) return 'fermer';
  const X = Number(x) || 0, W = Math.max(0, Number(w) || 0), T = Math.max(1, Number(total) || W || 1);
  if (franc && X < -T * PART_FRANC) return 'franc';
  if (v < -VITESSE) return 'ouvrir';
  if (v > VITESSE) return 'fermer';
  return W > 0 && X < -W / 2 ? 'ouvrir' : 'fermer';
}
