// WEBKIT N'APPLIQUE UNE FEUILLE ARRIVÉE QUE LORSQUE TOUTES CELLES EN ROUTE DANS <head> SONT LÀ (1er janv. 2027) ; Chromium l'applique aussitôt. Cette
// règle, rejouée dans Chromium (script posé avant la page) : une feuille arrivée pendant qu'une autre est attendue reste éteinte (`media="print"`)
// jusqu'à la dernière. `navigator.vendor` dit « Apple » comme Safari. Sert à prouver ici ce que la CI WebKit voit (reperes-fixes `RETENUE_WEBKIT=1`).
module.exports = () => {
  try { Object.defineProperty(Navigator.prototype, 'vendor', { get: () => 'Apple Computer, Inc.', configurable: true }); } catch (_) {}
  const enRoute = new Set(), eteintes = new Set();
  const fin = (l, ok) => { enRoute.delete(l); if (ok && enRoute.size) { l.media = 'print'; eteintes.add(l); } if (!enRoute.size) { for (const x of eteintes) x.removeAttribute('media'); eteintes.clear(); } };
  const pose = Node.prototype.appendChild;
  Node.prototype.appendChild = function (n) {
    if (this === document.head && n && n.tagName === 'LINK' && n.rel === 'stylesheet' && n.media !== 'not all') {
      enRoute.add(n); n.addEventListener('load', () => fin(n, true), { once: true, capture: true }); n.addEventListener('error', () => fin(n, false), { once: true, capture: true });
    }
    return pose.call(this, n);
  };
};
