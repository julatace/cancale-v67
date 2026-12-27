// Les images du tuto (vrm-tuto.js), arrêté à des instants choisis. node scripts/bancs/outils/vue-tuto.cjs <dossier> [ms,ms,…]
//   L=560 H=640 · LG=fr · PHOTO=haute|carree|sans · TITRE=long|court · CALME=1 · RAF=60 : une image toutes les 1/RAF s (pour un film)
'use strict';
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright');
const EXT = path.join(__dirname, '..', '..', '..', 'vinted-sync-extension'), V = process.env;
const svg = (w, h) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#cfd3d6"/><stop offset="1" stop-color="#a9aeb3"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><g transform="translate(${w / 2 - 50} ${h / 2 - 50})"><ellipse cx="50" cy="82" rx="46" ry="5" fill="#8d9298"/><path d="M6 66c0-14 2-26 10-31 7 6 17 6 23-1l24 21c10 6 27 6 32 16v8H6z" fill="#2f5d50"/><path d="M4 76h92v5c0 3-2 5-5 5H9c-3 0-5-2-5-5z" fill="#f4f4f2"/><path d="m43 40 8 7M49 45l8 7M55 51l8 6" stroke="#f4f4f2" stroke-width="2.4"/></g></svg>`);
const TITRES = { court: 'Baskets vertes en daim, taille 42', long: 'Baskets basses en daim vert forêt avec semelle blanche, très bon état, portées deux fois, taille 42 EU' };
(async () => {
  const [, , dos, quand] = process.argv; fs.mkdirSync(dos, { recursive: true });
  const L = Number(V.L) || 560, H = Number(V.H) || 640, photo = V.PHOTO === 'sans' ? '' : V.PHOTO === 'carree' ? svg(140, 140) : svg(120, 180);
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const c = await nav.newContext({ viewport: { width: L, height: H }, deviceScaleFactor: Number(V.D) || 2, locale: V.LG || 'fr-FR', reducedMotion: V.CALME ? 'reduce' : 'no-preference' });
  const p = await c.newPage(); p.on('pageerror', (e) => console.log('ERREUR', e.message));
  await p.setContent('<!doctype html><style>@font-face{font-family:Inter;src:url(data:font/woff2;base64,' + fs.readFileSync(path.join(EXT, 'inter-vrm.woff2')).toString('base64') + ');font-weight:100 900}body{margin:0;background:#000}#h{width:100vw;height:100vh}</style><div id="h"></div>');
  for (const f of ['vrm-ui.js', 'vrm-tuto.js']) await p.addScriptTag({ path: path.join(EXT, f) });
  await p.evaluate(async ([photo, titre]) => { await document.fonts.load('600 14px Inter'); vrmTuto.monter(document.getElementById('h'), 'stock', { id: '1', titre, photo }); window.R = document.querySelector('[data-tuto-boite]').shadowRoot; window.A = R.getAnimations(); }, [photo, V.TITRE === 'sans' ? '' : TITRES[V.TITRE] || TITRES.court]);
  await p.waitForTimeout(250);
  const T = V.RAF ? Array.from({ length: Math.floor(9.4 * V.RAF) }, (_, i) => Math.round(i * 1000 / V.RAF)) : (quand || '0,1500,2620,3300,5000,6080,7400,8900').split(',').map(Number);
  for (let i = 0; i < T.length; i++) {
    if (!V.CALME) await p.evaluate((t) => A.forEach((a) => { a.pause(); a.currentTime = Math.min(t, 9100); }), T[i]);
    await p.screenshot({ path: path.join(dos, V.RAF ? 'f' + String(i).padStart(4, '0') + '.png' : 't' + String(T[i]).padStart(4, '0') + '.png') });
  }
  await nav.close();
})().catch((e) => { console.log(e.stack); process.exit(1); });
