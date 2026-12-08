// scripts/mails-neuf/logo-plaque.cjs — LE LOGO DES E-MAILS SUR SA PLAQUE (7 déc.)
// Julien (photo de « Ta semaine », 7 déc.) : le logo « VRM » blanc était presque illisible sur un fond gris clair. Une
// boîte qui inverse les couleurs en mode sombre (Gmail sur iPhone et Android) éclaircit le haut graphite #22262B et
// assombrit le TEXTE, mais ne touche JAMAIS une image : le mot blanc restait blanc, sur du gris clair.
// ⇒ Le logo porte désormais SA plaque graphite (la couleur du haut, coins arrondis, fond transparent autour) : sur le
//   haut normal elle se fond (rien ne change à l'œil), sur un haut inversé elle garde le mot blanc lisible.
// Rendu 2x depuis public/mails/vrm-mot-blanc.png, aucune donnée : `node scripts/mails-neuf/logo-plaque.cjs`.
const path = require('path');
const R = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(R, 'node_modules', 'playwright'));
const { VERRE_PLAQUE } = { VERRE_PLAQUE: { l: 88, h: 30, rayon: 8, fond: '#22262B', motL: 72, motH: 18 } };

(async () => {
  const P = VERRE_PLAQUE;
  const b = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const page = await b.newPage({ deviceScaleFactor: 2, viewport: { width: P.l, height: P.h } });
  const mot = 'data:image/png;base64,' + require('fs').readFileSync(path.join(R, 'public', 'mails', 'vrm-mot-blanc.png')).toString('base64');
  await page.setContent(`<html><body style="margin:0;background:transparent"><div style="width:${P.l}px;height:${P.h}px;border-radius:${P.rayon}px;background:${P.fond};display:flex;align-items:center;justify-content:center"><img src="${mot}" width="${P.motL}" height="${P.motH}" style="display:block"></div></body></html>`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  await page.screenshot({ path: path.join(R, 'public', 'mails', 'vrm-logo-plaque.png'), omitBackground: true, clip: { x: 0, y: 0, width: P.l, height: P.h } });
  await b.close();
  console.log('public/mails/vrm-logo-plaque.png');
})();
