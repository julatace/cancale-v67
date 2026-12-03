// BANC — LE DISQUE « + » DE LA BARRE DU BAS EST AU MILIEU, AU PIXEL
// (3 déc., lot photos-parcours — Julien : « Le plus en bas là sur le téléphone, on dirait il a été rajouté un peu à la
// va-vite. Il est même pas centré. »)
//
// Mesuré sur main avant le lot : cinq onglets ÉGAUX + le « + » dans SA colonne entre le 2e et le 3e ⇒ deux onglets à
// gauche, trois à droite : le disque tombait à ~ −28 px du milieu à 390 px (2 × 1fr + 28 px sur 5 × 1fr + 56 px).
//
// L'app réelle (dist/), données INVENTÉES. Juge des boîtes rendues (getBoundingClientRect), jamais un libellé :
// C1. le centre du disque est le milieu de l'écran ET de la barre (|écart| ≤ 0,5 px) ;
// C2. les deux moitiés de la barre (onglets à gauche / onglets à droite du « + ») ont la même largeur (≤ 0,5 px) ;
// C3. le disque est DANS la barre (ni posé dessus ni sorti), centré dans la hauteur des onglets (≤ 1 px), au-dessus de la
//     zone sûre (une encoche simulée : 34 px de zone sûre en bas) ;
// C4. la cible du « + » ≥ 44 × 44, chaque onglet ≥ 44 × 44, aucun chevauchement ;
// C5. (3 déc., Julien : « améliore le bouton plus, c'est dégueulasse ») plus d'ANNEAU autour du « + » (le socle de 48 px du
//     matin est retiré : un ::before du bouton, plus large que le disque et visible, rend rouge) et aucun aplat VERT sur le
//     « + » ni sur l'onglet allumé ; l'onglet allumé n'a plus de carré plein derrière son icône ;
// C6. au toucher : une réaction courte (transition > 0 et ≤ 200 ms).
// Viewports : 390 × 844, 375 × 812 (encoche), 430 × 932 (encoche), 320 × 568 ; clair et sombre.
//
// `BANC_PORT` (défaut 7981), `CAPTURES=<dossier>`, `BANC_PLUS_STYLE=1…6` (juge un autre dessin que celui servi, posé sur la barre).
'use strict';
require('./_porte-banc.cjs');
const path = require('path');
const fs = require('fs'), http = require('http');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 7981;
const CAPTURES = process.env.CAPTURES || '';
const STYLE = process.env.BANC_PLUS_STYLE || '';

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? ' — ' + String(d).slice(0, 300) : '')); };

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });

const VUES = [
  { nom: '390', w: 390, h: 844, sur: 0 },
  { nom: '375-encoche', w: 375, h: 812, sur: 34 },
  { nom: '430-encoche', w: 430, h: 932, sur: 34 },
  { nom: '320', w: 320, h: 568, sur: 0 },
];

const ouvrir = async (b, vue, theme) => {
  const ctx = await b.newContext({ viewport: { width: vue.w, height: vue.h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await ctx.addInitScript((th) => { try { if (!localStorage.getItem('__banc_pose__')) { localStorage.setItem('__banc_pose__', '1'); localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_prenom', JSON.stringify('Julien')); localStorage.setItem('vrm_bascule_mineral_v1', '1'); localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: '2026-10-01T00:00:00Z' })); localStorage.setItem('vrm_apparence', JSON.stringify(th)); localStorage.setItem('vinted_dark', JSON.stringify(th === 'sombre')); } } catch (_) {} }, theme);
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await ctx.route('**/rest/v1/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '*/0' }, body: '[]' }));
  await ctx.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => document.querySelector('nav[data-n-onglets] .n-onglet-plus'), null, { timeout: 20000 }).catch(() => {});
  // L'encoche : Chromium n'a pas d'env(safe-area-inset-bottom) ; la zone sûre est posée par son jeton (celui que l'iPhone remplit).
  if (vue.sur) await pg.evaluate((s) => document.documentElement.style.setProperty('--n-bas-sur', s + 'px'), vue.sur);
  if (STYLE) await pg.evaluate((k) => { const n = document.querySelector('nav[data-n-onglets]'); if (n) n.setAttribute('data-n-plus-style', k); }, STYLE);
  await pg.waitForTimeout(1500);
  return { ctx, pg, errs };
};

const mesurer = (pg) => pg.evaluate(() => {
  const nav = document.querySelector('nav[data-n-onglets]');
  const plus = nav && nav.querySelector('.n-onglet-plus');
  const disque = plus && plus.querySelector('.n-onglet-plus-disque');
  if (!nav || !plus || !disque) return null;
  const R = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, d: r.right, b: r.bottom }; };
  const enfants = [...nav.children].filter((e) => e.offsetWidth > 0);
  const i = enfants.indexOf(plus);
  const onglets = [...nav.querySelectorAll(':scope > .n-onglet')].map(R);
  const gauche = enfants.slice(0, i).map(R), droite = enfants.slice(i + 1).map(R);
  const cs = getComputedStyle(document.documentElement);
  const hOnglets = parseFloat(cs.getPropertyValue('--n-h-onglets')) || 49;
  // Le socle : l'élément qui reçoit le disque (le bouton lui-même, ou son pseudo-élément ::before), avec un fond visible.
  const avant = getComputedStyle(plus, '::before');
  const socle = avant && avant.content && avant.content !== 'none' && avant.content !== 'normal'
    ? { w: parseFloat(avant.width), h: parseFloat(avant.height), fond: avant.backgroundColor, ombre: avant.boxShadow, img: avant.backgroundImage } : null;
  const dcs = getComputedStyle(disque);
  const dureeMs = (s) => Math.max(...String(s).split(',').map((x) => (/ms$/.test(x.trim()) ? parseFloat(x) : parseFloat(x) * 1000) || 0));
  // Vert : la teinte de l'accent de la nuit (#5BD68F) ou toute couleur dont le vert domine nettement.
  const vert = (c) => { const m = String(c || '').match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); if (!m) return false; const [r, g, bl, a] = [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]]; return a > 0.02 && g - Math.max(r, bl) > 40; };
  const avantD = getComputedStyle(disque, '::before');
  const actif = nav.querySelector('.n-onglet[aria-current="page"]');
  const icA = actif && actif.querySelector('.n-onglet-icone');
  const fondIc = icA ? getComputedStyle(icA).backgroundColor : '';
  return {
    vert: { disque: vert(dcs.backgroundColor) || vert(avantD.backgroundColor) || /91,\s*214,\s*143/.test(avantD.backgroundImage + dcs.backgroundImage), actif: !!actif && (vert(getComputedStyle(actif).color) || vert(fondIc) || vert(getComputedStyle(actif).backgroundColor)) },
    carreActif: !!icA && !/rgba\(0, 0, 0, 0\)|transparent/.test(fondIc), aActif: !!actif,
    vw: document.documentElement.clientWidth,
    nav: R(nav), plus: R(plus), disque: R(disque), onglets, gauche, droite, hOnglets,
    socle, transition: dureeMs(dcs.transitionDuration),
  };
});

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ dist/ absent — npm run build d\'abord'); process.exit(1); }
  await new Promise((r) => srv.listen(PORT, r));
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const vue of VUES) for (const theme of ['clair', 'sombre']) {
      const nom = `${vue.nom} ${theme}`;
      console.log(`\n── ${nom}`);
      const { ctx, pg, errs } = await ouvrir(b, vue, theme);
      try {
        const m = await mesurer(pg);
        if (!m) { dit(false, `${nom} : la barre et son « + » sont rendus`, 'absents'); continue; }
        const cx = m.disque.x + m.disque.w / 2, cy = m.disque.y + m.disque.h / 2;
        const milieuNav = m.nav.x + m.nav.w / 2;
        dit(Math.abs(cx - m.vw / 2) <= 0.5, `C1 ${nom} : le disque au milieu de l'écran (${cx.toFixed(2)} pour ${(m.vw / 2).toFixed(2)})`, (cx - m.vw / 2).toFixed(2) + ' px');
        dit(Math.abs(cx - milieuNav) <= 0.5, `C1 ${nom} : le disque au milieu de la barre`, (cx - milieuNav).toFixed(2) + ' px');
        const lg = m.gauche.length ? m.gauche[m.gauche.length - 1].d - m.gauche[0].x : 0;
        const ld = m.droite.length ? m.droite[m.droite.length - 1].d - m.droite[0].x : 0;
        dit(Math.abs(lg - ld) <= 0.5 && Math.abs((m.plus.x - m.nav.x) - (m.nav.d - m.plus.d)) <= 0.5, `C2 ${nom} : deux moitiés égales (${lg.toFixed(1)} / ${ld.toFixed(1)} px)`, `${lg.toFixed(1)} ≠ ${ld.toFixed(1)}`);
        const hautZone = m.nav.y, basZone = m.nav.y + m.hOnglets;
        dit(m.disque.y >= m.nav.y - 0.5 && m.disque.b <= basZone + 0.5, `C3 ${nom} : le disque est dans la barre, au-dessus de la zone sûre`, JSON.stringify({ disque: [m.disque.y, m.disque.b], barre: [hautZone, basZone] }));
        dit(Math.abs(cy - (hautZone + m.hOnglets / 2)) <= 1, `C3 ${nom} : centré dans la hauteur des onglets`, (cy - (hautZone + m.hOnglets / 2)).toFixed(2) + ' px');
        dit(m.plus.w >= 44 && m.plus.h >= 44 && m.disque.w >= 44 - 0.5, `C4 ${nom} : la cible du « + » ≥ 44 px (${m.plus.w.toFixed(0)} × ${m.plus.h.toFixed(0)}, disque ${m.disque.w.toFixed(0)})`);
        dit(m.onglets.every((o) => o.w >= 44 && o.h >= 44), `C4 ${nom} : chaque onglet ≥ 44 px`, m.onglets.map((o) => o.w.toFixed(0)).join(','));
        const tous = [...m.gauche, m.plus, ...m.droite];
        dit(tous.every((o, k) => k === 0 || o.x >= tous[k - 1].d - 0.5), `C4 ${nom} : aucun chevauchement`);
        const anneau = !!m.socle && m.socle.w > m.disque.w && (m.socle.fond !== 'rgba(0, 0, 0, 0)' || m.socle.img !== 'none' || (m.socle.ombre && m.socle.ombre !== 'none'));
        dit(!anneau, `C5 ${nom} : aucun anneau autour du « + »`, JSON.stringify(m.socle));
        dit(!m.vert.disque && !m.vert.actif, `C5 ${nom} : aucun vert sur le « + » ni sur l'onglet allumé`, JSON.stringify(m.vert));
        dit(m.aActif && !m.carreActif, `C5 ${nom} : l'onglet allumé sans carré plein derrière son icône`, JSON.stringify({ aActif: m.aActif, carre: m.carreActif }));
        dit(m.transition > 0 && m.transition <= 200, `C6 ${nom} : réaction courte au toucher (${m.transition} ms)`);
        dit(errs.length === 0, `${nom} : aucune erreur de page`, errs.join(' | '));
        if (CAPTURES) { fs.mkdirSync(CAPTURES, { recursive: true }); await pg.screenshot({ path: path.join(CAPTURES, `barre-plus-${vue.nom}-${theme}.png`), clip: { x: 0, y: vue.h - 110, width: vue.w, height: 110 } }); }
      } finally { await ctx.close(); }
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ok} ✅  ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
