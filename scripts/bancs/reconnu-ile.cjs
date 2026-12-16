// ════════════════════════════════════════════════════════════════════════════
//  BANC — « RECONNU PAR VRM » : L'ÎLE, LE ROBOT, LA COURTE EXPLICATION (14 déc., filigrane-dossiers)
//  Julien : « j'ai reconnu que tu as publié l'annonce sur un autre compte, voici le numéro » — « toujours sous la forme de
//  pop-up, un peu comme la Dynamic Island ». La VRAIE île (src/natif/Ile.jsx) et la VRAIE annonce (src/reconnu/annoncer.js), sur
//  une base INVENTÉE (outils/reconnu/banc.jsx) ; les événements ont la forme que la numérotation produit (eaReconnues / eaConflits :
//  audit-reconnu-filigrane.cjs l'exécute). 390 tactile, sombre et clair ; 1512 souris.
//   I1 la PREMIÈRE fois : la courte explication (3 étapes animées, le robot) AVANT l'île ; « Compris » ⇒ partie pour de bon ;
//   I2 l'île : le robot LIT puis sourit, « N° 231 reconnu », rien de poussé (le faux écran ne bouge pas), au-dessus de tout ;
//   I3 dépliée d'un toucher : « Republiée sur Marc », « N° 231 gardé », « Lucie → Marc », Compris / Pas le même article / Voir le dossier, 44 px ;
//   I4 une fois par événement : le même lot redonné ⇒ rien ; trois événements ⇒ UNE île « et 2 autres » ;
//   I5 « Pas le même article » ⇒ SON refus écrit (synchronisé), l'événement « défait » ; « Voir le dossier » ⇒ Mes articles sur SA fiche ;
//   I6 glisser vers le haut la ferme ; mouvement réduit ⇒ fondu seul (pas de capsule), le robot à son attitude finale.
//  Captures (regardées) : pilule, en cours d'étirement, dépliée ; l'explication au milieu et à la fin de son animation.
// ════════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = fs.existsSync(path.join(RACINE, 'node_modules')) ? path.join(RACINE, 'node_modules') : '/home/user/cancale-v67/node_modules';
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8977;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-reconnu-ile');
const DOSSIER = path.join(os.tmpdir(), 'banc-reconnu-ile-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

function construire() {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'reconnu', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [{ name: 'banc', setup(b) {
      b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    } }] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'reconnu', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

// Les événements tels que la numérotation les produit (eaReconnues / eaConflits, src/ecrans/Comptabilite.jsx).
const LOT1 = { reconnues: [{ cible: 'annonce:7002', id: '7002', sorte: 'annonce', numero: '231', par: 'marque', titre: 'Nike Air Max 90', uid: '222', fiche: 'f231', photo: 'PHOTO' }],
  numeros: { 7001: { numero: '231', accountId: '111', numberedAt: '2026-12-13T10:00:00Z' }, 7002: { numero: '231', accountId: '222', numberedAt: '2026-12-14T10:00:00Z' } }, presents: ['7002'] };
const LOT3 = { reconnues: [
  { cible: 'annonce:7102', id: '7102', sorte: 'annonce', numero: '240', par: 'marque', titre: 'Asics', uid: '222', fiche: 'f240' },
  { cible: 'annonce:7103', id: '7103', sorte: 'annonce', numero: '241', par: 'marque', titre: 'Puma', uid: '111', fiche: 'f241' }],
  conflits: [{ id: '7104', uid: '222', numero: '242', fiche: 'f242', titre: 'Adidas' }],
  numeros: { 7101: { numero: '240', accountId: '111' }, 7102: { numero: '240', accountId: '222' }, 7103: { numero: '241', accountId: '111' } }, presents: ['7102', '7103'] };
const LIRE = () => {
  const ile = document.querySelector('.n-ile'); if (!ile) return null;
  const r = ile.getBoundingClientRect();
  return { phase: ile.getAttribute('data-n-ile-phase'), n: ile.getAttribute('data-reconnu-ile'), numero: ile.getAttribute('data-reconnu-numero'), deplie: ile.getAttribute('data-n-ile-deplie'),
    robot: (ile.querySelector('[data-n-ile-robot]') || { getAttribute: () => '' }).getAttribute('data-n-ile-robot'), titre: (ile.querySelector('[data-n-ile-titre]') || {}).textContent || '',
    corps: (ile.querySelector('[data-n-ile-corps]') || {}).textContent || '', haut: Math.round(r.top), l: Math.round(r.width), h: Math.round(r.height), cx: Math.round(r.left + r.width / 2),
    lignes: [...ile.querySelectorAll('[data-reconnu-ligne]')].map((x) => ({ sorte: x.getAttribute('data-reconnu-ligne'), n: x.getAttribute('data-reconnu-numero'), txt: x.textContent.replace(/\s+/g, ' ').trim() })),
    gestes: [...ile.querySelectorAll('.n-ile-action, .n-ile-geste')].map((b) => { const q = b.getBoundingClientRect(); return { t: b.textContent.trim(), w: Math.round(q.width), h: Math.round(q.height) }; }),
    z: Number(getComputedStyle(ile.closest('.n-ile-zone')).zIndex),
    // Le centre de SA zone : l'écran au téléphone ; à l'ordinateur, la zone de contenu (à droite de la barre latérale, règle du 12 déc.).
    zcx: (() => { const z = ile.closest('.n-ile-zone').getBoundingClientRect(); return Math.round(z.left + z.width / 2); })() };
};
const journal = () => document.documentElement.getAttribute('data-reconnu-journal') || '';

// I7 (14 déc., « finitions ») : les gestes sont de vrais boutons (aucun soulignement, ≥ 44 px, un seul plein), la marge du bas
// = celle du haut (± 2 px), l'en-tête et le corps sur la même colonne de gauche.
const FINITIONS = () => {
  const i = document.querySelector('.n-ile'); const r = i.getBoundingClientRect();
  const gestes = [...i.querySelectorAll('[data-reconnu-ligne] button:not(.n-ile-ligne-toucher)')];
  const souligne = gestes.filter((b) => [b, ...b.querySelectorAll('*')].some((x) => /underline/.test(getComputedStyle(x).textDecorationLine))).map((b) => b.textContent.trim());
  const bas = gestes.length ? Math.max(...gestes.map((b) => b.getBoundingClientRect().bottom)) : r.bottom;
  const t = i.querySelector('.n-ile-toucher').getBoundingClientRect();
  const rondT = i.querySelector('.n-ile-toucher .n-ile-rond').getBoundingClientRect(), rondL = i.querySelector('[data-reconnu-ligne] .n-ile-rond').getBoundingClientRect();
  const colT = i.querySelector('.n-ile-toucher .n-ile-col').getBoundingClientRect(), colL = i.querySelector('[data-reconnu-ligne] .n-ile-col').getBoundingClientRect();
  return { souligne, hauteurs: gestes.map((b) => Math.round(b.getBoundingClientRect().height)), pleins: i.querySelectorAll('[data-n-ile-geste="plein"]').length,
    formes: gestes.map((b) => b.getAttribute('data-n-ile-geste')), haut: Math.round(t.top - r.top), basMarge: Math.round(r.bottom - bas),

    gauche: [Math.round(rondT.left - r.left), Math.round(rondL.left - r.left)], texte: [Math.round(colT.left - r.left), Math.round(colL.left - r.left)] };
};
const PILULE = () => {
  const i = document.querySelector('.n-ile'); const r = i.getBoundingClientRect();
  const a = i.querySelector('.n-ile-toucher .n-ile-rond').getBoundingClientRect();
  // les GLYPHES du titre (la boîte du titre s'étire sur la colonne : elle ne dit pas où le texte s'arrête)
  const rg = document.createRange(); rg.selectNodeContents(i.querySelector('.n-ile-toucher [data-n-ile-titre]')); const t = rg.getBoundingClientRect();
  return { axeRond: Math.round((a.top + a.bottom) / 2 - r.top), axeTexte: Math.round((t.top + t.bottom) / 2 - r.top), milieu: Math.round(r.height / 2),
    g: Math.round(a.left - r.left), d: Math.round(r.right - t.right) };
};

async function passe(nav, { largeur, hauteur, tactile, theme, reduit = false }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme, reducedMotion: reduit ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const nom = `R${largeur}-${theme}${reduit ? '-reduit' : ''}`;
  await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
  await page.waitForSelector('[data-banc-pret]', { state: 'attached' });
  const avantEcran = await page.evaluate(() => Math.round(document.querySelector('[data-banc-ligne="1"]').getBoundingClientRect().top));
  // I1 — la première fois : l'explication.
  const p1 = page.evaluate((l) => window.__annoncer({ ...l, reconnues: l.reconnues.map((r) => (r.photo === 'PHOTO' ? { ...r, photo: window.__photo } : r)), presents: new Set(l.presents), nomCompte: (u) => ({ 111: 'Lucie', 222: 'Marc' })[u] || '' }), LOT1);
  await page.waitForSelector('[data-rc-explication]', { timeout: 8000 });
  if (!reduit) { await page.waitForTimeout(largeur === 390 ? 1250 : 1000); await page.screenshot({ path: path.join(SHOTS, `${nom}-1-explication-milieu.png`) }); }
  const ex = await page.evaluate(() => ({ etape: document.querySelector('[data-rc-explication]').getAttribute('data-rc-explication'), ile: !!document.querySelector('.n-ile'),
    robot: (document.querySelector('.rc-scene [data-robot-attitude]') || { getAttribute: () => '' }).getAttribute('data-robot-attitude'), texte: (document.querySelector('[data-rc-texte]') || {}).textContent }));
  dit(ex.etape === 'marque' && !ex.ile && ex.robot === 'pose' && /marque/i.test(ex.texte || ''), `${nom} I1 la première fois : l’explication (étape 1, le robot pose la marque) AVANT l’île`, ex);
  await page.waitForSelector('[data-rc-explication="suit"]', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(700);
  const ex3 = await page.evaluate(() => ({ etape: document.querySelector('[data-rc-explication]').getAttribute('data-rc-explication'), texte: (document.querySelector('[data-rc-texte]') || {}).textContent,
    c: (() => { const b = document.querySelector('[data-rc-compris]').getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; })() }));
  dit(ex3.etape === 'suit' && ex3.c[1] >= 44, `${nom} I1 … les trois étapes s’enchaînent seules (« ${ex3.texte} »), « Compris » 44 px`, ex3);
  await page.screenshot({ path: path.join(SHOTS, `${nom}-2-explication-fin.png`) });
  await page.click('[data-rc-compris]');
  await page.waitForSelector('.n-ile[data-reconnu-ile]', { timeout: 8000 });
  dit(await page.evaluate(() => !document.querySelector('[data-rc-explication]') && !!window.__store.vrm_filigrane_explique), `${nom} I1 « Compris » ⇒ partie, notée (jamais revue)`);
  // I2 — l'île : capsule ⇒ étirement ⇒ pilule.
  if (!reduit) {
    await page.waitForTimeout(120);
    await page.screenshot({ path: path.join(SHOTS, `${nom}-3-etirement.png`) });
  }
  const mi = await page.evaluate(LIRE);
  await page.waitForFunction(() => { const i = document.querySelector('.n-ile'); return i && i.getAttribute('data-n-ile-phase') === 'ouvert'; }, null, { timeout: 4000 });
  await page.waitForTimeout(reduit ? 200 : 1300);
  const pil = await page.evaluate(LIRE);
  await page.screenshot({ path: path.join(SHOTS, `${nom}-4-pilule.png`) });
  const pc = await page.evaluate(PILULE);
  dit(Math.abs(pc.axeRond - pc.milieu) <= 1 && Math.abs(pc.axeTexte - pc.milieu) <= 1 && Math.abs(pc.g - pc.d) <= 3,
    `${nom} I7 pilule : le robot et le texte sur l’axe du milieu, même marge à gauche et à droite`, pc);
  const apresEcran = await page.evaluate(() => Math.round(document.querySelector('[data-banc-ligne="1"]').getBoundingClientRect().top));
  dit(pil && pil.n === '1' && pil.numero === '231' && /231/.test(pil.titre) && pil.robot === 'relie' && apresEcran === avantEcran && pil.z >= 20000,
    `${nom} I2 l’île « N° 231 reconnu », le robot a lu puis sourit (relie), au-dessus de tout, rien de poussé`, { mi, pil, avantEcran, apresEcran });
  dit(Math.abs(pil.cx - pil.zcx) <= 2 && (largeur > 800 || Math.abs(pil.cx - largeur / 2) <= 2) && pil.haut >= 0 && pil.haut < 60, `${nom} I2 en haut au centre (à l’ordinateur : de la zone de contenu)`, pil);
  if (!reduit) dit(mi && (mi.phase === 'capsule' || mi.robot === 'lit'), `${nom} I2 elle naît en capsule et le robot LIT d’abord`, mi);
  else dit(mi && mi.phase === 'ouvert' && mi.robot === 'relie', `${nom} I6 mouvement réduit : pas de capsule, le robot à son attitude finale`, mi);
  // I3 — dépliée.
  await page.click('.n-ile-toucher');
  await page.waitForSelector('.n-ile[data-n-ile-deplie] [data-reconnu-ligne]', { timeout: 4000 });
  await page.waitForTimeout(reduit ? 150 : 500);
  const dep = await page.evaluate(LIRE);
  await page.screenshot({ path: path.join(SHOTS, `${nom}-5-depliee.png`) });
  const fi = await page.evaluate(FINITIONS);
  dit(!fi.souligne.length && fi.hauteurs.length === 3 && fi.hauteurs.every((h) => h >= 44) && fi.pleins === 1 && fi.formes.join() === 'touche,touche,plein',
    `${nom} I7 de vrais boutons : deux touches, UN plein, ≥ 44 px, aucun soulignement`, fi);
  dit(Math.abs(fi.basMarge - fi.haut) <= 2, `${nom} I7 la marge du bas (${fi.basMarge}) = celle du haut (${fi.haut}), aucun vide`, fi);
  dit(fi.gauche[0] === fi.gauche[1] && fi.texte[0] === fi.texte[1], `${nom} I7 en-tête et corps sur la même colonne (rond, texte)`, fi);
  const l0 = dep.lignes[0] || {};
  dit(dep.lignes.length === 1 && l0.sorte === 'republiee' && /Republiée sur Marc/.test(l0.txt) && /N° 231 gardé/.test(l0.txt) && /Lucie → Marc/.test(l0.txt),
    `${nom} I3 dépliée : « Republiée sur Marc · N° 231 gardé · Lucie → Marc »`, dep.lignes);
  const g = dep.gestes.map((x) => x.t);
  dit(g.includes('Compris') && g.includes('Pas le même article') && g.includes('Voir le dossier') && dep.gestes.every((x) => x.h >= 44), `${nom} I3 les trois gestes, 44 px`, dep.gestes);
  const d = await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth); dit(d <= 0, `${nom} aucun débordement`, d);
  // I5 — « Voir le dossier ».
  await page.click('[data-reconnu-voir]');
  await page.waitForTimeout(600);
  const ouv = await page.evaluate(() => window.__ouvertures.slice(-1)[0] || null);
  dit(ouv && ouv.articles === true && ouv.ficheId === 'f231', `${nom} I5 « Voir le dossier » ⇒ Mes articles, sur SA fiche`, ouv);
  await page.waitForFunction(() => !document.querySelector('.n-ile'), null, { timeout: 4000 }).catch(() => {});
  // I4 — une fois ; trois ⇒ une île « +2 ».
  const n2 = await p1.then(() => page.evaluate((l) => window.__annoncer({ ...l, presents: new Set(l.presents), nomCompte: () => '' }), LOT1));
  dit(n2 === 0 && !(await page.evaluate(() => !!document.querySelector('.n-ile'))), `${nom} I4 le même événement redonné ⇒ rien (une fois)`, n2);
  await page.evaluate((l) => window.__annoncer({ ...l, presents: new Set(l.presents), nomCompte: (u) => ({ 111: 'Lucie', 222: 'Marc' })[u] || '' }), LOT3);
  await page.waitForSelector('.n-ile[data-reconnu-ile="3"]', { timeout: 6000 });
  await page.waitForTimeout(reduit ? 200 : 1300);
  const trois = await page.evaluate(() => ({ iles: document.querySelectorAll('.n-ile').length, ...((() => { const i = document.querySelector('.n-ile'); return { corps: (i.querySelector('[data-n-ile-corps]') || {}).textContent, robot: (i.querySelector('[data-n-ile-robot]') || { getAttribute: () => '' }).getAttribute('data-n-ile-robot') }; })()) }));
  dit(trois.iles === 1 && trois.corps === 'et 2 autres' && trois.robot === 'souci', `${nom} I4 trois événements ⇒ UNE île « et 2 autres » (un conflit dedans : le robot plisse les yeux)`, trois);
  await page.click('.n-ile-toucher');
  await page.waitForSelector('.n-ile [data-reconnu-ligne="conflit"]', { timeout: 4000 });
  await page.waitForTimeout(reduit ? 150 : 450);
  const dep3 = await page.evaluate(LIRE);
  await page.screenshot({ path: path.join(SHOTS, `${nom}-6-trois-depliee.png`) });
  // I7 : chaque ligne aligne ses gestes (deux touches côte à côte, une touche seule sur toute la largeur), UN plein pour l'île.
  const g3 = await page.evaluate(() => [...document.querySelectorAll('.n-ile [data-reconnu-ligne]')].map((li) => {
    const r = li.querySelector('.n-ile-ligne-gestes').getBoundingClientRect();
    return [...li.querySelectorAll('[data-n-ile-geste]')].map((b) => { const q = b.getBoundingClientRect(); return { f: b.getAttribute('data-n-ile-geste'), plein: Math.abs(q.width - r.width) <= 1, haut: Math.round(q.top) }; });
  }));
  const okLigne = (l) => { const t = l.filter((x) => x.f === 'touche'); return t.length === 2 ? (!t[0].plein && !t[1].plein && t[0].haut === t[1].haut) : t.every((x) => x.plein); };
  dit(g3.length === 3 && g3.every(okLigne) && g3.flat().filter((x) => x.f === 'plein').length === 1 && g3[2].some((x) => x.f === 'plein' && x.plein),
    `${nom} I7 trois lignes : deux touches côte à côte, une seule sur toute la largeur, UN plein (sous la dernière)`, g3);
  dit(dep3.lignes.map((x) => x.sorte).join() === 'republiee,publiee,conflit' && /Même article en ligne deux fois/.test(dep3.lignes[2].txt), `${nom} I4 dépliée : republiée, publiée, conflit (« Même article en ligne deux fois »)`, dep3.lignes);
  // I5 — « Pas le même article » sur la 1re ligne.
  await page.click('[data-reconnu-ligne="republiee"] [data-reconnu-pas-meme]');
  await page.waitForFunction(() => window.__store.vrm_reconnu_refus && window.__store.vrm_reconnu_refus['7102'], null, { timeout: 4000 }).catch(() => {});
  const ref = await page.evaluate(() => ({ refus: window.__store.vrm_reconnu_refus || null, defait: (window.__store.vrm_reconnu_historique || []).filter((x) => x.defait).map((x) => x.item) }));
  dit(ref.refus && ref.refus['7102'] && ref.refus['7102'].fiche === 'f240' && ref.defait.join() === '7102', `${nom} I5 « Pas le même article » ⇒ SON refus écrit pour CETTE annonce et CE dossier, l’événement « défait »`, ref);
  // I6 — glisser vers le haut ferme.
  await page.waitForSelector('.n-ile[data-reconnu-defait]', { timeout: 5000 }).catch(() => {});
  await page.waitForFunction(() => { const i = document.querySelector('.n-ile'); return i && i.getAttribute('data-n-ile-phase') === 'ouvert'; }, null, { timeout: 4000 }).catch(() => {});
  const b = await page.evaluate(() => { const r = document.querySelector('.n-ile').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.move(b.x, b.y); await page.mouse.down(); await page.mouse.move(b.x, b.y - 20, { steps: 3 }); await page.mouse.move(b.x, b.y - 70, { steps: 4 }); await page.mouse.up();
  const parti = await page.waitForFunction(() => !document.querySelector('.n-ile'), null, { timeout: 3000 }).then(() => true, () => false);
  dit(parti, `${nom} I6 glisser vers le haut la ferme`);
  dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  await ctx.close();
}

(async () => {
  await construire();
  const serveur = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const p of [{ largeur: 390, hauteur: 844, tactile: true, theme: 'dark' }, { largeur: 390, hauteur: 844, tactile: true, theme: 'light' },
      { largeur: 1512, hauteur: 945, tactile: false, theme: 'light' }, { largeur: 390, hauteur: 844, tactile: true, theme: 'dark', reduit: true }]) {
      console.log(`— ${p.largeur} ${p.theme}${p.reduit ? ' réduit' : ''}`); try { await passe(nav, p); } catch (e) { dit(false, `passe ${p.largeur} ${p.theme} : ${String(e.message || e).slice(0, 300)}`); }
    }
  } finally { serveur.close(); await nav.close(); fs.rmSync(DOSSIER, { recursive: true, force: true }); }
  console.log(`${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
