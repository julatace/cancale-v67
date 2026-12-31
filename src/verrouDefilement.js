// ── src/verrouDefilement.js — UN verrou de défilement partagé, compté (30 déc., iphone-stabilite) ──
// Avant : chaque fenêtre (Guichet, Visionneuse, « Où est l'article », la galerie, Relier un achat…) faisait
//   `avant = html.style.overflow; html.style.overflow = 'hidden'; … return () => { html.style.overflow = avant; }`.
// Deux fenêtres l'une dans l'autre fermées ENSEMBLE (React nettoie le parent AVANT l'enfant), ou dans un autre ordre que
// celui de l'ouverture : la dernière remettait le « hidden » de l'autre — la page ne défilait plus du tout, sur iPhone
// jusqu'à ce qu'on relance l'app. Ici, un compteur par élément : le premier verrou retient le style d'origine, le
// dernier rendu le remet ; l'ordre ne compte plus. Banc : scripts/bancs/iphone-stabilite.cjs (V1).
const etats = new WeakMap();

export function verrouillerDefilement(el) {
  const cible = el || (typeof document !== 'undefined' ? document.documentElement : null);
  if (!cible || !cible.style) return () => {};
  let e = etats.get(cible);
  if (!e) {
    e = { n: 0, valeur: cible.style.getPropertyValue('overflow'), priorite: cible.style.getPropertyPriority('overflow') };
    etats.set(cible, e);
  }
  e.n += 1;
  cible.style.setProperty('overflow', 'hidden');
  let rendu = false;
  return () => {
    if (rendu) return; rendu = true;
    const x = etats.get(cible); if (!x) return;
    x.n -= 1;
    if (x.n > 0) return;
    etats.delete(cible);
    if (x.valeur) cible.style.setProperty('overflow', x.valeur, x.priorite); else cible.style.removeProperty('overflow');
  };
}

// Le nombre de verrous posés sur un élément (pour les bancs).
export function verrousPoses(el) {
  const x = etats.get(el || document.documentElement);
  return x ? x.n : 0;
}
