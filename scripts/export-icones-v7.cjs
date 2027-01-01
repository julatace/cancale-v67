#!/usr/bin/env node
// LES ICÔNES v7 (30 déc. 2026) — décision de Julien : « Le noir avec le logo blanc, c'est magnifique. C'est ça qu'il me faut en carré. »
//   Le logo PLAT : les trois lettres en BLANC sur un carré NOIR (#000). Remplace le logo de verre (v6) partout.
//   Source UNIQUE : public/vrm-marque-icone.svg (symbole #vrm, viewBox 0 0 407.1 100) — jamais redessiné à la main.
//   Rendu par Chromium (Playwright). NOMS NEUFS (-v7) : une icône publiée ne change jamais de contenu (caches de l'iPhone).
//   Grand (≥ 48 px) : les trois lettres. Petit (16/32 px : barre de Chrome, onglet) : le V de SON logo, les trois lettres
//   y feraient 4 px de haut. Centrage OPTIQUE : la boîte des lettres est centrée, puis décalée de la moitié de l'écart
//   entre le centre de la boîte et le centre de l'encre (le V porte son poids en haut).
//   node scripts/export-icones-v7.cjs [--planche dossier]   (réécrit public/vrm-*-v7*, vinted-sync-extension/icon-*.png, logo-vrm*.png)
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const PUB = path.join(R, 'public'), EXT = path.join(R, 'vinted-sync-extension');
const D = (fs.readFileSync(path.join(PUB, 'vrm-marque-icone.svg'), 'utf8').match(/ d="([^"]+)"/) || [])[1];
if (!D) { console.error('tracé introuvable dans public/vrm-marque-icone.svg'); process.exit(1); }
const NOIR = '#000000', BLANC = '#FFFFFF';
// Les deux dessins : les trois lettres (boîte entière) et le V seul (coupé à la verticale où son bras rejoint le R).
const DESSINS = {
  mot: { vb: [0, 0, 407.1, 100], clip: null },
  v: { vb: [0, 0, 128, 100], clip: 'M0 0H128V100H0Z' },
};
// Décalage optique vertical (en part de la hauteur de la boîte), mesuré une fois sur l'encre par Chromium.
const OPTIQUE = {};
function svg(taille, { dessin = 'mot', part = 0.72, rayon = 0.22, plein = false, marge = 0 } = {}) {
  const d = DESSINS[dessin], [vx, vy, vw, vh] = d.vb, tuile = taille - 2 * marge;
  const w = tuile * part, h = w * vh / vw;
  const x = (taille - w) / 2, y = (taille - h) / 2 + (OPTIQUE[dessin] || 0) * h;
  const rx = plein ? 0 : tuile * rayon;
  const clip = d.clip ? `<clipPath id="c"><path d="${d.clip}"/></clipPath>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${taille}" height="${taille}" viewBox="0 0 ${taille} ${taille}">${clip ? `<defs>${clip}</defs>` : ''}`
    + `<rect${marge ? ` x="${marge}" y="${marge}"` : ''} width="${tuile}" height="${tuile}" rx="${rx.toFixed(2)}" fill="${NOIR}"/>`
    + `<svg x="${x.toFixed(3)}" y="${y.toFixed(3)}" width="${w.toFixed(3)}" height="${h.toFixed(3)}" viewBox="${vx} ${vy} ${vw} ${vh}">`
    + `<path fill="${BLANC}" fill-rule="evenodd"${d.clip ? ' clip-path="url(#c)"' : ''} d="${D}"/></svg></svg>`;
}
// LA LISTE — [dossier, nom, taille, options]
const PART_MOT = 0.72;       // la tuile validée : les lettres à ~72 % de la largeur
const LISTE = [
  [PUB, 'vrm-icon-v7-32.png', 32, { dessin: 'v', part: 0.62 }],
  ...[48, 72, 96, 144, 192, 256, 384, 512].map(t => [PUB, `vrm-icon-v7-${t}.png`, t, { part: t <= 48 ? 0.82 : PART_MOT }]),
  // maskable : carré plein, lettres dans la zone sûre (cercle de 80 % : 0,66 de large y tient, coins compris)
  ...[192, 512].map(t => [PUB, `vrm-maskable-v7-${t}.png`, t, { part: 0.66, plein: true }]),
  // iOS arrondit lui-même et ignore la transparence : carré plein
  ...[[180, ''], [152, '-152'], [167, '-167']].map(([t, n]) => [PUB, `vrm-apple-touch-icon-v7${n}.png`, t, { part: PART_MOT, plein: true }]),
  ...[96, 192].map(t => [PUB, `vrm-logo-v7-${t}.png`, t, { part: 0.8 }]),
  // L'extension (noms fixes : le paquet change de version, pas l'adresse)
  [EXT, 'icon-16.png', 16, { dessin: 'v', part: 0.7, rayon: 0.2 }],
  [EXT, 'icon-32.png', 32, { dessin: 'v', part: 0.62 }],
  [EXT, 'icon-48.png', 48, { part: 0.82 }],
  [EXT, 'icon-128.png', 128, { part: 0.78, marge: 16 }],   // 1er janv. : la marge transparente demandée par Google (dessin de 96 px)
  [EXT, 'logo-vrm-96.png', 96, { part: 0.8 }],
  [EXT, 'logo-vrm.png', 192, { part: 0.8 }],
];
module.exports = { svg, DESSINS, LISTE, OPTIQUE };

async function mesurerOptique(page) {
  for (const [nom, d] of Object.entries(DESSINS)) {
    const [, , vw, vh] = d.vb, W = 1200, H = Math.round(W * vh / vw);
    const src = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${d.vb.join(' ')}">${d.clip ? `<defs><clipPath id="c"><path d="${d.clip}"/></clipPath></defs>` : ''}<path fill="#fff" fill-rule="evenodd"${d.clip ? ' clip-path="url(#c)"' : ''} d="${D}"/></svg>`;
    const cy = await page.evaluate(async ({ src, W, H }) => {
      const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src); await im.decode();
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      const px = g.getImageData(0, 0, W, H).data; let s = 0, sy = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = px[(y * W + x) * 4 + 3] / 255; s += a; sy += a * (y + 0.5); }
      return sy / s / H;   // centre de l'encre, en part de la hauteur
    }, { src, W, H });
    // centre de l'encre au-dessus de 0,5 ⇒ l'œil voit le dessin trop haut ⇒ on descend de la MOITIÉ de l'écart
    OPTIQUE[nom] = Math.max(0, (0.5 - cy) / 2);
    console.log(`optique ${nom} : encre à ${(cy * 100).toFixed(1)} % ⇒ descend de ${(OPTIQUE[nom] * 100).toFixed(1)} % de sa hauteur`);
  }
}

if (require.main === module) (async () => {
  const { chromium } = require('playwright');
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
  const p = await b.newPage();
  await p.setContent('<body style="margin:0;background:transparent"></body>');
  await mesurerOptique(p);
  for (const [dir, nom, t, o] of LISTE) {
    await p.setViewportSize({ width: t, height: t });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg(t, o)}</body></html>`);
    await p.screenshot({ path: path.join(dir, nom), omitBackground: true, clip: { x: 0, y: 0, width: t, height: t } });
    console.log(path.relative(R, path.join(dir, nom)), fs.statSync(path.join(dir, nom)).size);
  }
  // le favicon vectoriel (le V : il s'affiche à 16 px dans l'onglet)
  fs.writeFileSync(path.join(PUB, 'vrm-icon-v7.svg'), svg(64, { dessin: 'v', part: 0.62 }) + '\n');
  console.log('public/vrm-icon-v7.svg');
  await b.close();
})().catch(e => { console.error(e); process.exitCode = 1; });
