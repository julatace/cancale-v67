// (8 déc., maquette v3) Les gestes d'une rangée d'Annonces au téléphone : la maquette de Julien n'a plus de « ⋯ » sur la rangée,
// le bouton des gestes (`[data-ad-gestes]`) est dans le GLISSEMENT (« Plus », à côté de Baisser et Republier). Ce helper fait ce
// que fait le doigt : glisser la rangée vers la gauche (vrais événements pointeur sur la rangée), jusqu'à ce que le bouton soit à
// découvert. Sans glissement (grille, ordinateur, ancien « ⋯ »), il ne fait rien. Rend vrai quand le bouton est touchable.
'use strict';
async function decouvrirGestes(pg, sel, i = 0) {
  return pg.evaluate(async ({ s, i }) => {
    const b = document.querySelectorAll(s)[i]; if (!b) return false;
    const rap = b.closest('.n-ar-rapides'); if (!rap) return true;
    const rangee = b.closest('[data-ad-rangee]'); if (!rangee) return false;
    if (rangee.getAttribute('data-ad-ouvert') === '1') return true;
    rangee.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 80));
    const gl = rangee.querySelector('.n-ar-glisse'); const r = gl.getBoundingClientRect();
    const y = r.top + r.height / 2, x0 = r.right - 30;
    const ev = (t, x) => gl.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 9, clientX: x, clientY: y, button: 0, pointerType: 'touch', isPrimary: true }));
    ev('pointerdown', x0);
    for (let k = 1; k <= 8; k++) { ev('pointermove', x0 - k * 40); await new Promise((ok) => setTimeout(ok, 16)); }
    ev('pointerup', x0 - 320);
    await new Promise((ok) => setTimeout(ok, 450));
    return rangee.getAttribute('data-ad-ouvert') === '1';
  }, { s: sel, i });
}
module.exports = { decouvrirGestes };
