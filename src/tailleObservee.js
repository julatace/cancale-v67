// (31 déc.) Observer la taille d'un élément SANS boucle de mise en page. Un rappel de ResizeObserver qui écrit un style changeant la
// hauteur de la page (« --vrm-barre-bas », « --vrm-pastille-h ») fait changer la taille de `document.body`, observé par la grille
// d'Annonces : Safari et Chrome signalent « ResizeObserver loop completed with undelivered notifications » (banc toucher-webkit, W2).
// Le rappel part donc à l'image suivante, une fois par image au plus. La PREMIÈRE mesure reste à l'appelant (avant la peinture).
export function observerTaille(cibles, rappel) {
  if (typeof ResizeObserver !== 'function') return () => {};
  let image = 0, ro = null;
  const plusTard = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f) => setTimeout(f, 16);
  const annuler = typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : clearTimeout;
  try {
    ro = new ResizeObserver(() => { if (image) return; image = plusTard(() => { image = 0; rappel(); }); });
    for (const c of cibles) if (c) ro.observe(c);
  } catch (_) { ro = null; }
  return () => { if (image) annuler(image); image = 0; try { if (ro) ro.disconnect(); } catch (_) {} };
}
