// ═════════════════════════════════════════════════════════════════════════════
//  (12 déc., notifs-iphone) Les pop-up de l'app sont des notifications d'iPhone : une carte en haut, quelques secondes.
//  Un banc qui touche un bouton qu'elle couvre fait comme un humain : il la renvoie d'un glisser vers le haut (le geste
//  de l'app, src/natif/Ile.jsx), puis touche. Seulement si une carte COUVRE la cible ; rien sinon.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
async function ecarterIlesSur(pg, sel, maxMs = 20000) {
  const fin = Date.now() + maxMs;
  while (Date.now() < fin) {
    const p = await pg.evaluate((sel) => {
      const cible = [...document.querySelectorAll(sel)].find((x) => x.getClientRects().length); if (!cible) return null;
      const c = cible.getBoundingClientRect();
      const ile = [...document.querySelectorAll('.n-ile, .n-retour-bulle')].find((n) => { const r = n.getBoundingClientRect(); return r.width && r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top; });
      if (!ile) return null;
      const r = ile.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 40), retour: ile.classList.contains('n-retour-bulle') };
    }, sel).catch(() => null);
    if (!p) return;
    if (p.retour) { await pg.locator('.n-retour-bulle [data-retour-fermer]').first().click({ timeout: 2000 }).catch(() => {}); await pg.waitForTimeout(400); continue; }
    await pg.evaluate(({ x, y }) => {
      const el = document.elementFromPoint(x, y); if (!el) return;
      const ev = (t, yy) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 9, pointerType: 'touch', isPrimary: true, clientX: x, clientY: yy, button: 0 }));
      ev('pointerdown', y); ev('pointermove', y - 12); ev('pointermove', y - 40); ev('pointermove', y - 70); ev('pointerup', y - 70);
    }, p).catch(() => {});
    await pg.waitForTimeout(500);
  }
}
module.exports = { ecarterIlesSur };
