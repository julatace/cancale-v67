// ════════════════════════════════════════════════════════════════════════════
//  BANC — LE ROBOT QUI GUIDE : L'ÎLE, UN MESSAGE, « POURQUOI », UN GESTE (19 déc., app-intelligente)
//  Julien : « bravo, je vois que tu as 4 comptes Vinted connectés… » ; « il faut pas que ce soit du spamming, et il faut que ça
//  soit expliqué ». La VRAIE île (src/natif/Ile.jsx), le VRAI message (src/robot/ileMessage.js) choisi par les VRAIES règles
//  (src/robot/profil.js, guide.js, anomalies.js), sur des profils INVENTÉS (outils/robot-guide/banc.jsx). 390 tactile sombre et
//  clair, 1512 sombre.
//   G1 « 4 comptes Vinted » : l'île en haut au centre, au-dessus de tout, rien de poussé, le robot sourit ;
//   G2 la pilule calme (aucun bouton) ; dépliée : Plus tard / Non merci côte à côte, UN plein en dernier, 44 px ; rien ne déborde ;
//   G3 un toucher déplie « Pourquoi je te dis ça » et sa raison ;
//   G4 « Non merci » ⇒ SA réponse notée, l'île partie ; le geste ⇒ l'écran du geste ;
//   G5 ce qui ne va pas (un compte pas lu depuis 30 h) : le robot plisse les yeux, le geste + « Ignorer » ;
//   G6 jamais deux îles à la fois.
//  Captures (regardées) : pilule, dépliée, l'anomalie.
// ════════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = fs.existsSync(path.join(RACINE, 'node_modules')) ? path.join(RACINE, 'node_modules') : '/home/user/cancale-v67/node_modules';
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8979;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-robot-guide');
const DOSSIER = path.join(os.tmpdir(), 'banc-robot-guide-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

function construire() {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'robot-guide', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [{ name: 'banc', setup(b) {
      b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    } }] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'robot-guide', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

// Un jeudi à 14 h (Paris) ; des profils inventés.
const MAINT = Date.parse('2026-12-17T13:00:00Z');
const J = 86400e3;
const site = (etat) => ({ etat, n: 1 });
const FAITS4 = { vinted: [0, 1, 2, 3].map((i) => ({ uid: String(9000 + i), login: 'vendeur' + i, pro: false })),
  sites: { vinted: site('relie'), leboncoin: site('pasrelie'), vestiaire: site('pasrelie'), ebay: site('pasrelie') },
  outils: { kops: { etat: 'jamais' }, vtools: { etat: 'jamais' } }, ext: 'ok', telephone: false, inscritLe: MAINT - 90 * J,
  prixAchat: { connus: 5, total: 5 }, plateformes: [], langue: 'fr', usage: { compta: 3 } };
// (26 déc., <robot-parle-vrai>) Il ne pousse plus un bravo : la PREMIÈRE semaine, où trouver ce qui vient d'être relié.
const FAITSK = { ...FAITS4, vinted: FAITS4.vinted.slice(0, 1), outils: { kops: { etat: 'relie', achats: 12 }, vtools: { etat: 'jamais' } }, inscritLe: MAINT - 2 * J };
const LU = MAINT - 75 * 3600e3;
const ENTREE = { comptes: [{ uid: '9000', login: 'vendeur0', lu: LU, achats: LU }] };
const MEMO_VU = { v: 1, vu: { [`lecture-arretee|${LU}`]: MAINT - 3600e3 } };

const LIRE = () => {
  const ile = document.querySelector('.n-ile'); if (!ile) return null;
  const r = ile.getBoundingClientRect(); const z = ile.closest('.n-ile-zone');
  return { n: document.querySelectorAll('.n-ile').length, id: ile.getAttribute('data-robot-guide'), sorte: ile.getAttribute('data-robot-guide-sorte'), phase: ile.getAttribute('data-n-ile-phase'),
    robot: (ile.querySelector('[data-n-ile-robot]') || { getAttribute: () => '' }).getAttribute('data-n-ile-robot'),
    titre: (ile.querySelector('[data-n-ile-titre]') || {}).textContent || '', corps: (ile.querySelector('[data-n-ile-corps]') || {}).textContent || '',
    haut: Math.round(r.top), gauche: Math.round(r.left), droite: Math.round(r.right), cx: Math.round(r.left + r.width / 2),
    zcx: z ? Math.round(z.getBoundingClientRect().left + z.getBoundingClientRect().width / 2) : null, z: z ? Number(getComputedStyle(z).zIndex) : 0,
    deplie: ile.getAttribute('data-n-ile-deplie'), pourquoi: (ile.querySelector('[data-robot-pourquoi]') || {}).textContent || '',
    gestes: [...ile.querySelectorAll('[data-n-ile-geste]')].map((b) => { const q = b.getBoundingClientRect(); return { f: b.getAttribute('data-n-ile-geste'), t: b.textContent.trim(), w: Math.round(q.width), h: Math.round(q.height), d: Math.round(q.right), haut: Math.round(q.top) }; }) };
};

async function passe(nav, { largeur, hauteur, tactile, theme }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme });
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const nom = `G${largeur}-${theme}`;
  await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
  await page.waitForSelector('[data-banc-pret]', { state: 'attached' });
  const avant = await page.evaluate(() => Math.round(document.querySelector('[data-banc-ligne="1"]').getBoundingClientRect().top));
  // G0 — un habitué à 4 comptes : aucun bravo poussé.
  const t0 = await page.evaluate((a) => window.__tour(a), { faits: FAITS4, maintenant: MAINT });
  dit(!t0, `${nom} G0 un habitué, 4 comptes : ni bravo ni astuce poussés`, t0);
  // G1 — Kops vient d'être relié (première semaine).
  const t1 = await page.evaluate((a) => window.__tour(a), { faits: FAITSK, maintenant: MAINT });
  dit(t1 && t1.id === 'kops', `${nom} G1 les règles choisissent « Kops relié »`, t1);
  await page.waitForSelector('.n-ile[data-robot-guide]', { timeout: 15000 });
  await page.waitForFunction(() => { const i = document.querySelector('.n-ile'); return i && i.getAttribute('data-n-ile-phase') === 'ouvert'; }, null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const p1 = await page.evaluate(LIRE);
  await page.screenshot({ path: path.join(SHOTS, `${nom}-1-pilule.png`) });
  const apres = await page.evaluate(() => Math.round(document.querySelector('[data-banc-ligne="1"]').getBoundingClientRect().top));
  dit(p1 && /Kops/.test(p1.titre + p1.corps) && p1.robot === 'relie' && apres === avant && p1.z >= 20000,
    `${nom} G1 « ${p1 && p1.titre} · ${p1 && p1.corps} », le robot relie, au-dessus de tout, rien de poussé`, { p1, avant, apres });
  dit(p1 && p1.haut >= 0 && p1.haut < 64 && Math.abs(p1.cx - p1.zcx) <= 2, `${nom} G1 en haut, au centre de sa zone`, p1);
  // G2 — la pilule est calme : aucun bouton tant qu'il ne la touche pas.
  dit(p1 && p1.gestes.length === 0, `${nom} G2 la pilule : aucun bouton avant son toucher (calme)`, p1 && p1.gestes);
  // G3 — « Pourquoi je te dis ça ».
  await page.click('.n-ile-toucher');
  await page.waitForSelector('.n-ile [data-robot-pourquoi]', { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(500);
  const p3 = await page.evaluate(LIRE);
  await page.screenshot({ path: path.join(SHOTS, `${nom}-2-pourquoi.png`) });
  dit(p3 && p3.deplie === '1' && /Pourquoi je te dis ça/.test(p3.pourquoi) && /achats sur Kops/.test(p3.pourquoi), `${nom} G3 un toucher déplie « Pourquoi je te dis ça » et sa raison`, p3 && p3.pourquoi);
  const deb3 = await page.evaluate(() => { const i = document.querySelector('.n-ile'); return i ? Math.round(i.getBoundingClientRect().bottom) : 0; });
  dit(deb3 > 0 && deb3 < hauteur, `${nom} G3 dépliée, elle tient dans l’écran`, deb3);
  const g = p3 ? p3.gestes : [];
  const pleins = g.filter((x) => x.f === 'plein'), touches = g.filter((x) => x.f === 'touche');
  dit(pleins.length === 1 && touches.length === 2 && g.every((x) => x.h >= 44) && touches.map((x) => x.t).join() === 'Plus tard,Non merci' && touches[0].haut === touches[1].haut && g[g.length - 1].f === 'plein' && pleins[0].w > touches[0].w * 1.8,
    `${nom} G2 dépliée : Plus tard / Non merci côte à côte, UN plein en dernier sur toute la largeur, 44 px`, g);
  const deb = await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth);
  dit(deb <= 0 && p3 && p3.gauche >= 0 && p3.droite <= largeur && g.every((x) => x.d <= largeur), `${nom} G2 rien ne déborde`, { deb, p3 });
  const coupe = await page.evaluate(() => { const c = document.querySelector('.n-ile [data-robot-pourquoi] .n-ile-corps'); return c ? c.scrollHeight - c.clientHeight : -1; });
  dit(coupe === 0, `${nom} G3 la raison se lit en entier (jamais « … »)`, coupe);
  // G4 — « Non merci ».
  await page.click('[data-robot-guide-non]');
  await page.waitForFunction(() => !document.querySelector('.n-ile'), null, { timeout: 4000 }).catch(() => {});
  const r4 = await page.evaluate(() => ({ rep: window.__reponses.slice(-1)[0] || null, ile: !!document.querySelector('.n-ile') }));
  dit(r4.rep && r4.rep.id === 'kops' && r4.rep.etat === 'non' && !r4.ile, `${nom} G4 « Non merci » : SA réponse notée, l’île partie`, r4);
  // G5 — ce qui ne va pas.
  const t5 = await page.evaluate((a) => window.__tour(a), { faits: FAITS4, entree: ENTREE, maintenant: MAINT, memoire: MEMO_VU });
  dit(t5 && t5.id === 'lecture-arretee', `${nom} G5 plus aucun compte lu depuis 3 jours : dit`, t5);
  await page.waitForSelector('.n-ile[data-robot-guide="lecture-arretee"]', { timeout: 6000 }).catch(() => {});
  // G6 — un second tour pendant que l'île est là : jamais deux îles.
  await page.evaluate((a) => window.__tour(a), { faits: FAITSK, maintenant: MAINT });
  await page.waitForTimeout(1700);
  const p5 = await page.evaluate(LIRE);
  dit(p5 && p5.n === 1, `${nom} G6 jamais deux îles à la fois`, p5 && p5.n);
  await page.click('.n-ile-toucher');
  await page.waitForSelector('.n-ile [data-robot-guide-ignorer]', { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(500);
  Object.assign(p5 || {}, { gestes: (await page.evaluate(LIRE) || {}).gestes || [] });
  await page.screenshot({ path: path.join(SHOTS, `${nom}-3-anomalie.png`) });
  dit(p5 && p5.robot === 'souci' && /3 jours/.test(p5.titre + p5.corps) && p5.gestes.filter((x) => x.f === 'plein').length === 1 && p5.gestes.some((x) => x.t === 'Ignorer') && p5.gestes.every((x) => x.h >= 44),
    `${nom} G5 « ${p5 && p5.titre} · ${p5 && p5.corps} » : le robot plisse les yeux, le geste + « Ignorer »`, p5);
  await page.click('[data-robot-guide-geste="lecture-arretee"]');
  await page.waitForTimeout(400);
  const r5 = await page.evaluate(() => ({ rep: window.__reponses.slice(-1)[0] || null, aller: window.__allers.slice(-1)[0] || null }));
  dit(r5.rep && r5.rep.etat === 'fait' && r5.aller && r5.aller.tab === 'vintedaccounts', `${nom} G4 le geste ⇒ « fait » noté, Mes comptes ouvert`, r5);
  dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  await ctx.close();
}

(async () => {
  try { await construire(); } catch (e) { dit(false, 'la page du banc se construit (outils/robot-guide/banc.jsx)', String(e.message || e).slice(0, 400)); console.log(`${verts} vert(s), ${rouges} rouge(s)`); process.exit(1); }
  const serveur = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const p of [{ largeur: 390, hauteur: 844, tactile: true, theme: 'dark' }, { largeur: 1512, hauteur: 945, tactile: false, theme: 'dark' }, { largeur: 390, hauteur: 844, tactile: true, theme: 'light' }]) {
      console.log(`— ${p.largeur} ${p.theme}`); try { await passe(nav, p); } catch (e) { dit(false, `passe ${p.largeur} ${p.theme} : ${String(e.message || e).slice(0, 300)}`); }
    }
  } finally { serveur.close(); await nav.close(); fs.rmSync(DOSSIER, { recursive: true, force: true }); }
  console.log(`${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
