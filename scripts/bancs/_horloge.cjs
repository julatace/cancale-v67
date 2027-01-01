// _horloge.cjs — une base INVENTÉE vit à une date : le banc et la page aussi (sinon un 1er janvier, « cette année » est vide et un banc juste rougit).
//   const H = require('./_horloge.cjs')('2026-12-26T18:00:00+01:00');  puis  await page.addInitScript(H.source);
'use strict';
module.exports = (quand) => {
  const D = Date, ecart = D.parse(quand) - D.now();
  const poser = (g, e) => { const V = g.Date; g.Date = class extends V { constructor(...a) { super(...(a.length ? a : [V.now() + e])); } static now() { return V.now() + e; } }; };
  poser(globalThis, ecart);
  return { ecart, source: `(${poser})(window, ${ecart});` };
};
