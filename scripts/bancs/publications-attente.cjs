// ════════════════════════════════════════════════════════════════════════════
//  BANC — « PUBLICATIONS EN ATTENTE » DANS L'APP (27 déc., lot publications)
//  La VRAIE liste (src/enAttente/Publications.jsx) et les VRAIES règles de la file, base inventée (outils/publications/).
//   L1  un cadre par compte, le compte ouvert dit « Ouvert » ; chaque article : photo, titre, prix, ce qu'il attend ;
//   L2  le compte, l'heure, le prix (garde du prix mini), monter, pause, retirer : écrits dans la file ou la fiche ;
//   L3  un lot changé de compte ; un article pas encore en attente l'est au compte choisi, jamais « tout de suite » ;
//   L4  parti entre-temps ⇒ « Trop tard », rien d'écrit ; le réglage « Publier seule » ; vide ⇒ le premier geste ; pas lue ⇒ dit ;
//   L5  cibles ≥ 44, aucun débordement, aucune clé crue, au plus un plein. 390 tactile et 1512, clair et sombre.
//  `--prouve` : mutations de la liste ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules'), path.join(RACINE, '..', '..', '..', 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright')); const esbuild = require(path.join(NM, 'esbuild'));
const { photosDessinees } = require('./_photos-dessinees.cjs');
const PORT = Number(process.env.BANC_PORT) || 8987, PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-publications');
const DOS = path.join(os.tmpdir(), 'banc-publications-build-' + process.pid); fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOS, { recursive: true });
let v = 0, r = 0; const dit = (ok, q, d) => { if (ok) { v++; if (!PROUVE) console.log('  ✅ ' + q); } else { r++; if (!PROUVE) console.log('  ❌ ' + q + (d !== undefined ? '\n     ' + JSON.stringify(d).slice(0, 500) : '')); } };
const MUT = {
  'l’onglet décide du compte': ['Publications.jsx', "compte: p.compte, attendre: true })", "compte: '111', attendre: true })"],
  'mis en attente = parti tout de suite': ['Publications.jsx', 'compte: p.compte, attendre: true }', 'compte: p.compte }'],
  'la garde du prix sautée': ['Publications.jsx', 'if (!g.ok) {', 'if (false) {'],
  'un refus dit « noté »': ['Publications.jsx', "setDit(r && r.ok ?", 'setDit(true ?'],
  'la liste pas lue dite vide': ['Publications.jsx', 'const rien', 'const rien'],
};
delete MUT['la liste pas lue dite vide'];
async function construire(mut) {
  const m = fs.readFileSync(path.join(RACINE, 'src/App.jsx'), 'utf8').match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOS, 'icones.jsx'); fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  await esbuild.build({ entryPoints: [path.join(RACINE, 'outils/publications/banc.jsx')], outfile: path.join(DOS, 'banc.js'), bundle: true, loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"', 'import.meta.url': 'self.location.href' }, alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'],
    plugins: [{ name: 'banc', setup(b) { b.onResolve({ filter: /agir[\\/]porte\.js$/ }, () => ({ path: path.join(RACINE, 'outils/publications/porte-banc.js') })); b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils/en-attente/app-banc.js') })); b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils/en-attente/app-banc.js') }));
      if (mut) b.onLoad({ filter: /enAttente[\\/]Publications\.jsx$/ }, (a) => { const s = fs.readFileSync(a.path, 'utf8'); if (!s.includes(MUT[mut][1])) throw new Error('mutation introuvable : ' + mut); return { contents: s.replace(MUT[mut][1], () => MUT[mut][2]), loader: 'jsx', resolveDir: path.dirname(a.path) }; }); } }] });
  fs.copyFileSync(path.join(RACINE, 'outils/publications/index.html'), path.join(DOS, 'index.html'));
}
const TY = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
const servir = () => new Promise((ok) => { const s = http.createServer((q, p) => { const f = path.join(DOS, q.url.split('?')[0] === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(DOS) || !fs.existsSync(f)) { p.writeHead(404); p.end(); return; } p.writeHead(200, { 'content-type': TY[path.extname(f)] || 'application/octet-stream' }); p.end(fs.readFileSync(f)); }); s.listen(PORT, '127.0.0.1', () => ok(s)); });
const LIRE = () => { const f = document.querySelector('[data-pub-feuille]'); return { n: f && f.getAttribute('data-pub-feuille'), dit: ((document.querySelector('[data-pub-dit]') || {}).textContent || ''), groupes: [...document.querySelectorAll('[data-pub-groupe]')].map((g) => g.getAttribute('data-pub-groupe') + ':' + ((g.querySelector('[data-pub-ouvert]') || { getAttribute: () => '-' }).getAttribute('data-pub-ouvert'))),
  l: Object.fromEntries([...document.querySelectorAll('[data-pub-l]')].map((e) => [e.getAttribute('data-pub-l'), { e: (e.querySelector('[data-pub-etat]') || {}).textContent, img: !!e.querySelector('img') }])), ordre: [...document.querySelectorAll('[data-pub-groupe="vinted:111"] [data-pub-l]')].map((e) => e.getAttribute('data-pub-l')) }; };
const JUGE = () => { const b = document.querySelector('[data-pub-feuille]'); const vis = (e) => { const q = e.getBoundingClientRect(); return q.width > 1 && q.height > 1; };
  return { petits: [...b.querySelectorAll('.pubf button, .pubf select, .pubf input:not([type=checkbox]), .pubf a')].filter(vis).filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => e.textContent.slice(0, 20)), debord: document.scrollingElement.scrollWidth - innerWidth, coupe: [...b.querySelectorAll('.pubf-b, .pubf-pan, .pubf-champ')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.slice(0, 30)), cles: document.body.innerText.match(/\bpubf\.[\w.]+/g) || [], pleins: [...b.querySelectorAll('[data-n-variante="plein"]')].filter(vis).length }; };
async function parcours(nav, ph, { nom, w, h, tactile, sombre }) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, hasTouch: tactile, deviceScaleFactor: tactile ? 2 : 1, locale: 'fr-FR', timezoneId: 'Europe/Paris' }); await ctx.addInitScript((p) => { window.__PH = p; }, ph);
  const pg = await ctx.newPage(); const err = []; pg.on('pageerror', (e) => err.push(String(e))); pg.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) err.push(m.text().slice(0, 200)); });
  const U = `http://127.0.0.1:${PORT}/?${sombre ? 'theme=dark' : 'x=1'}`; const cap = async (n) => { if (!PROUVE) { await pg.waitForTimeout(350); await pg.screenshot({ path: path.join(SHOTS, `${nom}-${n}.png`) }); } };
  const clic = async (s) => { await pg.locator(s).first().click(); await pg.waitForTimeout(180); }; const J = () => pg.evaluate(() => window.__file()); const S = () => pg.evaluate(() => window.__store());
  try {
    await pg.goto(U); await pg.waitForSelector('[data-pub-l="vinted:31"] img'); let e = await pg.evaluate(LIRE);
    dit(e.n === '6' && e.groupes.join() === 'vinted:111:1,vinted:-,vinted:222:0'.replace('vinted:-', 'vinted::-') && /Prêt à publier/.test(e.l['vinted:31'].e) && /Part à/.test(e.l['vinted:33'].e) && /Attend le compte boutique_deux/.test(e.l['vinted:34'].e) && /À compléter\s: la taille/.test(e.l['vinted:35'].e) && /Choisis le compte/.test(e.l['vinted:36'].e) && /En ligne/.test(e.l['vinted:37'].e) && /Prêt\s: choisis/.test(e.l['f:ea38aaaaa'].e) && /le prix/.test(e.l['f:ea39aaaaa'].e), nom + ' L1 : chaque compte a son cadre, chaque article dit ce qu’il attend', e);
    await cap('1-liste');
    await clic('[data-pub-ouvrir-l="vinted:34"]'); await cap('2-gestes'); let j = await pg.evaluate(JUGE); dit(!j.petits.length && j.debord <= 0 && !j.coupe.length && !j.cles.length && j.pleins <= 1, nom + ' L5 : cibles, débordement, textes', j);
    await pg.selectOption('[data-pub-compte]', '111'); await pg.waitForTimeout(250); let f = await J();
    dit(f['vinted:34'].compte === '111' && f['vinted:34'].attendre === true && (await S()).vrm_fiches_neuves.ea34aaaaa.compte === '111', nom + ' L2 : le compte change, dans la file et sur la fiche', f['vinted:34']);
    await clic('[data-pub-ouvrir-l="vinted:32"]'); await clic('[data-pub-geste="monter"]'); e = await pg.evaluate(LIRE); dit(e.ordre[0] === 'vinted:32', nom + ' L2 : monter', e.ordre);
    await clic('[data-pub-geste="pause"]'); e = await pg.evaluate(LIRE); dit((await J())['vinted:32'].pause === true && /En pause/.test(e.l['vinted:32'].e), nom + ' L2 : pause', e.l['vinted:32']);
    await clic('[data-pub-ouvrir-l="vinted:31"]'); const q = await pg.evaluate(() => { const d = new Date(Date.now() + 26 * 3600000), p = (x) => String(x).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; });
    await pg.fill('[data-pub-heure]', q); await clic('[data-pub-geste="heure"]'); f = await J(); dit(f['vinted:31'].prog && f['vinted:31'].prog.a > Date.now() + 25 * 3600000, nom + ' L2 : l’heure', f['vinted:31']);
    await clic('[data-pub-ouvrir-l="vinted:31"]'); await pg.fill('[data-pub-prix]', '5'); await clic('[data-pub-geste="prix"]'); e = await pg.evaluate(LIRE); const p1 = (await S()).vrm_fiches_neuves.ea31aaaaa.prix;
    await clic('[data-pub-geste="prix"]'); const p2 = (await S()).vrm_fiches_neuves.ea31aaaaa; dit(p1 === 42 && /sous ton minimum/.test(e.dit) && p2.prix === 5 && p2.prixSousPlancherOk === 500, nom + ' L2 : un prix sous le minimum demande SA confirmation', { p1, d: e.dit, p2: p2.prix });
    await clic('[data-pub-select]'); await pg.locator('[data-pub-coche="vinted:36"]').click(); await pg.locator('[data-pub-coche="f:ea38aaaaa"]').click(); await pg.waitForTimeout(150); await pg.locator('[data-pub-lot]').scrollIntoViewIfNeeded(); await cap('3-lot');
    await pg.selectOption('[data-pub-lot] [data-pub-compte]', '222'); await pg.waitForTimeout(300); f = await J();
    dit(f['vinted:36'].compte === '222' && f['vinted:38'] && f['vinted:38'].compte === '222' && f['vinted:38'].attendre === true && !f['vinted:38'].confirme, nom + ' L3 : deux articles mis en attente du compte choisi, rien ne part', f['vinted:38']);
    // Partie pendant qu'il regarde.
    await clic('[data-pub-ouvrir-l="vinted:35"]'); await pg.evaluate(() => { const o = window.__file; void o; }); await pg.evaluate(() => window.__majSans && window.__majSans()); await pg.evaluate(() => { window.__tard = true; });
    await pg.evaluate(() => { const f = window.__file(); f['vinted:35'].etat = 'en-cours'; const d = window.dispatchEvent; window.dispatchEvent = () => true; window.__majFile(() => f); window.dispatchEvent = d; });
    await clic('[data-pub-geste="retirer"]'); e = await pg.evaluate(LIRE); dit(/Trop tard/.test(e.dit) && (await J())['vinted:35'].etat === 'en-cours', nom + ' L4 : partie entre-temps ⇒ « Trop tard », rien d’écrit', e.dit);
    await clic('[data-pub-regle="seule"]'); dit((await S()).vrm_publier_reglages.ouverture === 'seule', nom + ' L4 : SON réglage « Publier seule »');
    await pg.evaluate(() => document.querySelector('[data-pub-libres]') && document.querySelector('[data-pub-libres]').scrollIntoView()); await cap('4-bas');
    await pg.goto(U + '&vide=1'); await pg.waitForSelector('[data-pub-vide]'); await cap('5-vide'); await clic('[data-pub-creer]'); await pg.waitForTimeout(500); dit(await pg.evaluate(() => window.__preparer === true), nom + ' L4 : vide ⇒ « Préparer un article »');
    await pg.goto(U + '&ko=1'); await pg.waitForSelector('[data-pub-feuille="pas-su"]'); dit(/Liste pas lue/.test(await pg.evaluate(() => document.body.innerText)) && !(await pg.$('[data-pub-vide]')), nom + ' L4 : pas lue ⇒ dit, jamais « vide »');
    dit(!err.length, nom + ' : aucune erreur de page', err);
  } catch (x) { dit(false, nom + ' : le parcours va au bout', String(x).slice(0, 400)); } finally { await ctx.close(); }
}
(async () => {
  const s = await servir(); const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const ph = await photosDessinees(nav, [['31', 'veste', '#4d6d92'], ['32', 'robe', '#a4574e'], ['33', 'sac', '#7b5a3c'], ['34', 'veste', '#2d2f33'], ['35', 'robe', '#4f7a5b'], ['36', 'sac', '#b9a27f'], ['37', 'livre', '#8a4b3b'], ['38', 'lampe', '#c9b27a'], ['39', 'veste', '#77716a']]);
  const V = [{ nom: '390-clair', w: 390, h: 844, tactile: true }, { nom: '390-sombre', w: 390, h: 844, tactile: true, sombre: true }, { nom: '1512-clair', w: 1512, h: 950 }, { nom: '1512-sombre', w: 1512, h: 950, sombre: true }];
  let manque = 0;
  if (PROUVE) for (const m of Object.keys(MUT)) { await construire(m); r = 0; await parcours(nav, ph, V[0]); console.log((r ? '✅' : '❌') + ` mutation « ${m} » ⇒ ${r} rouge(s)`); if (!r) manque++; }
  else { await construire(); for (const x of V) { console.log('— ' + x.nom); await parcours(nav, ph, x); } manque = r; }
  await nav.close(); s.close(); fs.rmSync(DOS, { recursive: true, force: true });
  console.log(PROUVE ? `\n${manque ? '❌' : '✅'} mutations : ${Object.keys(MUT).length - manque}/${Object.keys(MUT).length}` : `\n${manque ? '❌' : '✅'} banc publications-attente : ${v} verts, ${r} rouge(s) — ${SHOTS}`); process.exit(manque ? 1 : 0);
})();
