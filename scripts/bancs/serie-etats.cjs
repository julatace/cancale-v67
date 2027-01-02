// ═══════════════════════════════════════════════════════════
//  BANC — « PUBLIER EN SÉRIE », LES ÉTATS QUI BLOQUENT UN CLIENT (1er janv. 2027, v20-publier-serie)
//  Le VRAI Serie.jsx (outils/serie/banc.jsx), catalogue et tailles INVENTÉS (_publier-monde.cjs), photos dessinées. Rien de réel.
//   S. LES TAILLES suivent la catégorie : vêtement S/M/L, chaussure 42, enfant « 4 ans », LIVRE sans taille ⇒ il devient « prêt » et part
//      (avant : `sansTaille` n'était posé nulle part, un livre ou un sac restait « à vérifier » pour toujours) ;
//   M. ce qui MANQUE est nommé sur la carte et au pied de l'article ; plus rien ne manque ⇒ la phrase s'en va ;
//   V. « Vérifier N articles » : le geste plein quand rien n'est prêt ; valider ouvre le SUIVANT, depuis son haut, puis la grille ;
//   G. le bilan en gros chiffres (≥ 28 px) = le compte des cartes ;
//   R. un article arrêté par le site est COMPTÉ et sa raison est dite ;
//   P. une photo dont la retouche rate part en ORIGINALE ;
//   L. au pied, le plein tient sur une ligne ; X. le groupe douteux est à un toucher.
//  `--prouve` : mutations ⇒ le banc DOIT rougir. `BANC_LARGEURS` (défaut 390-clair,390-sombre,1512-clair,1512-sombre).
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules'), path.join(RACINE, '..', '..', '..', 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright')); const esbuild = require(path.join(NM, 'esbuild'));
const { ARBRE, GRILLES, photos } = require('./_publier-monde.cjs');
const PORT = Number(process.env.BANC_PORT) || 8995, PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-serie-etats');
const DOSSIER = path.join(os.tmpdir(), 'banc-serie-etats-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(path.join(DOSSIER, 'a'), { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };
const MUTATIONS = {
  'livre-sans-taille-bloque': ['src/serie/serie.js', [['  if (!a || !a.champs || !g) return null;', '  return null;']]],
  'habitude-contredit': ['src/serie/analyse.js', [["hab && (!catIa || AU.concordent('categorie', catIa, hab))", 'hab']]],
  'manque-pas-dit': ['src/serie/Serie.jsx', [["const attend = attendExt(x), manque = e === 'verifier' ? manqueArticle(x) : [];", 'const attend = attendExt(x), manque = [];']]],
  'pas-de-suite': ['src/serie/Serie.jsx', [['const n = suite ? prochainAVerifier(ici) : -1;', 'const n = -1;']]],
  'arrete-pas-compte': ['src/masse/Masse.jsx', [["['arretes', b.arretes], ", '']]],
  'originale-perdue': ['src/serie/Serie.jsx', [["map((p) => p && (p.img || p.src))", 'map((p) => p && p.img)']]],
};
function plug(mutation) {
  return { name: 'banc', setup(b) {
    const vers = (re, f) => b.onResolve({ filter: re }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', f) }));
    // L'app du banc : l'adresse de SA base (celle de ce serveur), sans quoi le catalogue n'est jamais lu.
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: 'app', namespace: 'app-etats' })); b.onLoad({ filter: /./, namespace: 'app-etats' }, () => ({ contents: "export const SUPABASE_URL = ''; export const sbAuth = () => ({});", loader: 'js' }));
    vers(/ecrans[\\/]Ebay\.jsx$/, 'app-banc.js'); vers(/compteBloqueEtat\.js$/, 'compte-bloque-banc.js'); vers(/BoutonExtension\.jsx$/, 'bouton-extension-banc.jsx');
    if (!mutation) return;
    const [fichier, paires] = MUTATIONS[mutation];
    b.onLoad({ filter: new RegExp(fichier.replace(/[/.]/g, (c) => (c === '/' ? '[\\\\/]' : '\\.')) + '$') }, (a) => { let s = fs.readFileSync(a.path, 'utf8');
      for (const [de, v] of paires) { if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation); s = s.split(de).join(v); }
      return { contents: s, loader: /\.jsx$/.test(a.path) ? 'jsx' : 'js', resolveDir: path.dirname(a.path) }; });
  } };
}
async function construire(mutation) {
  const m = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8').match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx'); fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const commun = { bundle: true, loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"', 'import.meta.url': 'self.location.href' }, alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [plug(mutation)] };
  await esbuild.build({ ...commun, entryPoints: [path.join(RACINE, 'outils', 'serie', 'banc.jsx')], outfile: path.join(DOSSIER, 'a', 'banc.js') });
  await esbuild.build({ ...commun, entryPoints: [path.join(RACINE, 'src', 'serie', 'pixels.worker.js')], outfile: path.join(DOSSIER, 'a', 'pixels.worker.js'), format: 'esm' });
  await esbuild.build({ ...commun, entryPoints: [path.join(RACINE, 'src', 'serie', 'vrac', 'vrac.worker.js')], outfile: path.join(DOSSIER, 'a', 'vrac.worker.js'), format: 'esm' });
  fs.copyFileSync(path.join(RACINE, 'outils', 'serie', 'index.html'), path.join(DOSSIER, 'a', 'index.html'));
}
// La base inventée : le catalogue et les grilles de tailles, à leur vraie forme projetée ; le reste ne répond pas.
function base(req, res) {
  const u = new URL(req.url, 'http://x'), id = u.searchParams.get('id') || '', sel = u.searchParams.get('select') || '', ok = (j) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(j)); };
  if (id === 'eq.vinted_catalogue') return ok([{ ...(/at:/.test(sel) ? { at: '2026-12-30T10:00:00Z' } : {}), ...(/corps/.test(sel) ? { c: JSON.stringify(ARBRE) } : {}) }]);
  if (/vinted_tailles_/.test(id)) return ok([...id.matchAll(/vinted_tailles_(\d+)/g)].filter((m) => m[1] in GRILLES).map((m) => ({ id: 'vinted_tailles_' + m[1], o: (GRILLES[m[1]] || []).map((t, i) => ({ id: 100 + i, t })), s: GRILLES[m[1]] ? null : true })));
  res.writeHead(503); res.end();
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.includes('/rest/')) return base(req, res);
  const f = path.join(DOSSIER, 'a', u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); }); s.listen(PORT, '127.0.0.1', () => ok(s)); });
const cases = (page) => page.evaluate(() => (document.querySelector('[data-ms-cases]') || { getAttribute: () => '' }).getAttribute('data-ms-cases'));
const etats = (page) => page.evaluate(() => [...document.querySelectorAll('[data-se-art]')].map((e) => e.getAttribute('data-se-etat')));
const attr = (page, sel, a) => page.evaluate(([s, x]) => { const e = document.querySelector(s); return e ? e.getAttribute(x) : null; }, [sel, a]);

async function jouer(nav, { nom, largeur, tactile, sombre }, jeu) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: largeur < 700 ? 844 : 960 }, hasTouch: tactile, colorScheme: sombre ? 'dark' : 'light' });
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const cap = (n) => (PROUVE ? null : page.screenshot({ path: path.join(SHOTS, `${nom}-${n}.png`), animations: 'disabled' }));
  const toucher = async (sel) => { const l = page.locator(sel).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); return tactile ? l.tap({ force: true }) : l.click({ force: true }); };
  const ouvrir = async (q, fichiers, avant = null) => {
    await page.goto(`http://127.0.0.1:${PORT}/?plan=pro&ia=1&iams=40${q}${sombre ? '&theme=dark' : ''}`); await page.waitForSelector('[data-se-fichiers]');
    if (avant) await page.evaluate(avant);
    await page.setInputFiles('[data-se-fichiers]', fichiers); await page.waitForFunction((k) => document.querySelectorAll('[data-se-photo]').length === k, fichiers.length, { timeout: 60000 });
  };
  const preparer = async () => { await toucher('[data-se-lancer]'); await page.waitForSelector('[data-se-prog-fini="1"]', { state: 'attached', timeout: 120000 }); await page.waitForTimeout(500); };
  try {
    await page.goto(`http://127.0.0.1:${PORT}/?plan=pro&ia=1${sombre ? '&theme=dark' : ''}`); await page.waitForSelector('[data-se-fichiers]'); await cap('0-vide');
    await ouvrir('&jeu=varies', jeu); await cap('1-photos');
    const pl = await page.evaluate(() => [...document.querySelectorAll('[data-se] .n-feuille-pied .n-bouton')].map((b) => { const r = document.createRange(); r.selectNodeContents(b); return { t: b.innerText.trim(), l: new Set([...r.getClientRects()].filter((x) => x.width > 2).map((x) => Math.round(x.top / 14))).size, h: Math.round(b.getBoundingClientRect().height) }; }));
    dit(pl.length === 2 && pl.every((x) => x.h <= 52), `${nom} L : chaque bouton du pied tient sur une ligne`, pl);
    await preparer(); await cap('2-grille');
    // M + G : ce qui manque, nommé ; les gros chiffres = les cartes
    const m = await page.evaluate(() => [...document.querySelectorAll('[data-se-art]')].map((e) => { const x = e.querySelector('[data-se-manque], [data-se-question]'); return x ? x.innerText : ''; }));
    dit(m.length === 4 && m.every((x) => /prix/i.test(x)) && !m.some((x) => /photo/i.test(x)) && !/catégorie/i.test(m[1]), `${nom} M : chaque carte nomme ce qui manque `, m);
    const gros = await page.evaluate(() => { const b = document.querySelector('.ms-case b'); return b ? parseFloat(getComputedStyle(b).fontSize) : 0; });
    dit(gros >= 28 && await cases(page) === 'aVerifier:4', `${nom} G : « 4 à vérifier » en gros chiffre`, [gros, await cases(page)]);
    // V : le parcours, article par article
    dit(await attr(page, '[data-se-verifier]', 'data-se-verifier') === '4' && (await page.evaluate(() => [...document.querySelectorAll('[data-se] [data-n-variante="plein"]')].filter((b) => b.getBoundingClientRect().width > 1).length)) === 1, `${nom} V : rien de prêt ⇒ LE bouton plein est « Vérifier 4 articles »`);
    await toucher('[data-se-verifier]');
    const attendues = [['XS', 'S', 'M'], ['41', '42', '43'], ['4 ans / 104 cm'], null], choix = ['M', '42', '4 ans / 104 cm', null];
    for (let i = 0; i < 4; i++) {
      await page.waitForSelector(`[data-se-relu="${i}"]`, { timeout: 8000 });
      await page.waitForTimeout(150);
      const haut = await page.evaluate(() => { const c = document.querySelector('[data-se] .n-feuille-corps'); return c ? Math.round(c.scrollTop) : -1; });
      const cat = ["Femmes > Vêtements > Robes > Robes d'été", 'Hommes > Chaussures > Baskets', 'Enfants > Filles > Robes', 'Divertissement > Livres > Littérature et fiction'][i];
      // (2 janv. 2027, Julien : « ce n'est pas à moi de faire ça ») la catégorie lue est POSÉE, « à vérifier » : plus rien à toucher.
      const pc = await page.evaluate(() => ({ demande: document.querySelectorAll('[data-se-cat]').length, dite: (document.querySelector('[data-se-relu] [data-na-champ="categorie"]') || {}).innerText || '' }));
      if (i !== 1) { dit(!pc.demande && pc.dite.includes(cat.split(' > ').pop()), `${nom} C${i + 1} : la catégorie lue est posée sans être demandée (jamais SA catégorie habituelle à la place)`, pc); await cap(`3-cat-${i + 1}`); }
      await page.waitForFunction((k) => (k ? !!document.querySelector('[data-se-relu] [data-na-choix="taille"]') : !!document.querySelector('[data-se-relu] [data-na-taille="sans"]')), choix[i], { timeout: 8000 }).catch(() => {});
      const t = await page.evaluate(() => ({ opts: [...document.querySelectorAll('[data-se-relu] [data-na-choix="taille"]')].map((b) => b.getAttribute('data-na-valeur')), sans: !!document.querySelector('[data-se-relu] [data-na-taille="sans"]') }));
      dit(choix[i] ? attendues[i].every((x) => t.opts.includes(x)) && !t.sans : t.sans && !t.opts.length, `${nom} S${i + 1} : ${choix[i] ? 'tailles de sa catégorie (' + attendues[i].join(', ') + ')' : 'le livre : aucune taille demandée'}`, t);
      if (i) dit(haut <= 2, `${nom} V : l'article ${i + 1} s'ouvre par son haut`, haut);
      if (i === 0 || i === 3) await cap(`3-article-${i + 1}`);
      if (choix[i] && !(await page.$('[data-se-relu] [data-na-choix="taille"][aria-checked="true"]'))) await toucher(`[data-se-relu] [data-na-choix="taille"][data-na-valeur="${choix[i]}"]`);
      if (i === 0 || i === 3) { await page.locator(choix[i] ? '[data-se-relu] [data-na-champ="taille"]' : '[data-se-relu] [data-na-taille="sans"]').first().scrollIntoViewIfNeeded().catch(() => {}); await cap(`3-taille-${i + 1}`); }
      dit(/prix/.test(await attr(page, '.n-feuille-pied [data-se-manque]', 'data-se-manque') || ''), `${nom} M : au pied, « Il manque : prix »`);
      await page.fill('[data-se-relu] [data-na-saisie="prix"]', String(10 + i));
      // (1er janv.) Un livre ne part jamais sous un titre fabriqué (« Littérature et fiction bleu ») : son vrai titre est demandé, et « Titre du livre » suffit à le remplir.
      if (i === 3) { dit(/titre/.test(await attr(page, '.n-feuille-pied [data-se-manque]', 'data-se-manque') || ''), `${nom} M : le livre : « Il manque : titre »`);
        await page.fill('[data-se-relu] [data-na-saisie="modele"]', 'Le Grand Voyage'); await page.waitForTimeout(700);
        const tl = await page.inputValue('[data-se-relu] [data-na-saisie="titre"]').catch(() => null); dit(tl === 'Le Grand Voyage', `${nom} M : « Titre du livre » remplit le titre de l'annonce`, tl); }
      if (i === 3) dit(await attr(page, '.n-feuille-pied [data-se-manque]', 'data-se-manque') === null, `${nom} M : plus rien ne manque ⇒ la phrase s'en va`);
      await toucher('[data-se-valider]');
    }
    await page.waitForSelector('[data-se-vue="grille"]', { timeout: 8000 }); await page.waitForTimeout(400);
    dit((await etats(page)).join() === 'pret,pret,pret,pret' && await cases(page) === 'prets:4', `${nom} S : les 4 sont prêts, le LIVRE compris`, [await etats(page), await cases(page)]);
    await page.evaluate(() => { const c = document.querySelector('[data-se] .n-feuille-corps'); if (c) c.scrollTop = 0; }); await cap('4-prets');
    await toucher('[data-se-publier]'); await page.waitForFunction(() => Object.keys(window.__file().jobs).length === 4 && document.querySelector('[data-ms-fermer-fini]'), null, { timeout: 30000 }).catch(() => {});
    dit(await page.evaluate(() => Object.keys(window.__file().jobs).length) === 4, `${nom} S : les 4 partent`); await page.waitForTimeout(400); await cap('5-fin');
    // R : la file arrête un article ⇒ compté, raison dite
    await page.evaluate(() => { window.__fileMaj((j) => { const k = Object.keys(j)[1]; j[k] = { ...j[k], etat: 'arrete', raison: 'Vinted demande une photo plus nette.' }; return j; }); window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { quoi: 'aussifile' } })); });
    await page.waitForFunction(() => document.querySelector('[data-ms-statut="arrete"]'), null, { timeout: 8000 }).catch(() => {});
    dit(/arretes:1/.test(await cases(page)) && /plus nette/.test(await page.evaluate(() => (document.querySelector('[data-se-arret]') || {}).innerText || '')), `${nom} R : « 1 arrêté », avec la raison de Vinted`, await cases(page)); await cap('6-arrete');
    // P : la retouche rate ⇒ l'originale part
    await ouvrir('&jeu=varies', jeu.slice(1, 3), () => { const o = HTMLCanvasElement.prototype.getContext; let n = 0; const g = CanvasRenderingContext2D.prototype.getImageData; window.__rater = () => { CanvasRenderingContext2D.prototype.getImageData = function (...a) { if (this.canvas.width > 500 && n++ < 1) throw new Error('mémoire'); return g.apply(this, a); }; }; void o; });
    await page.evaluate(() => window.__rater()); await preparer();
    await toucher('[data-se-ouvrir="0"]'); await page.waitForSelector('[data-se-relu]'); await page.fill('[data-se-relu] [data-na-saisie="prix"]', '12');
    if (!(await page.$('[data-se-relu] [data-na-choix="taille"][aria-checked="true"]'))) await toucher('[data-se-relu] [data-na-choix="taille"]');
    // (31 déc., constat 16) Valider mène à l'article suivant à vérifier (ici l'autre photo) : on revient à la grille, elle n'a que celui-ci de prêt.
    await toucher('[data-se-valider]'); await page.waitForSelector('[data-se-relu="1"]'); await toucher('[data-se-retour]'); await page.waitForSelector('[data-se-vue="grille"]'); await toucher('[data-se-publier]'); await page.waitForFunction(() => window.__crees.length === 1, null, { timeout: 20000 }).catch(() => {});
    const cr = await page.evaluate(() => window.__crees); dit(cr.length === 1 && cr[0].photos === 1, `${nom} P : retouche ratée ⇒ la photo d'origine part`, cr);
  } catch (e) { dit(false, `${nom} : interrompu`, String((e && e.message) || e).slice(0, 400)); await cap('echec'); }
  dit(!erreurs.length, `${nom} : aucune erreur de page`, erreurs); await ctx.close();
}
(async () => {
  const lancer = async (mutation, tailles) => { await construire(mutation); const s = await servir(); const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
    try { const jeu = []; for (const x of ['vetement', 'chaussure', 'enfant', 'livre']) { const [p] = await photos(nav, x, 1); jeu.push({ ...p, name: x + '.jpg' }); }
      for (const t of tailles) { const [l, th] = t.split('-'); await jouer(nav, { nom: t, largeur: Number(l), tactile: Number(l) < 700, sombre: th === 'sombre' }, jeu); } } finally { await nav.close(); await new Promise((ok) => s.close(ok)); } };
  if (PROUVE) { let ko = 0; for (const m of Object.keys(MUTATIONS)) { rouges = 0; verts = 0; await lancer(m, ['390-clair']); console.log(`${rouges ? '✅' : '❌'} « ${m} » ⇒ ${rouges ? rouges + ' rouge(s)' : 'PAS rouge'}`); if (!rouges) ko++; } process.exit(ko ? 1 : 0); }
  await lancer('', (process.env.BANC_LARGEURS || '390-clair,390-sombre,1512-clair,1512-sombre').split(','));
  console.log(`\n${rouges ? '❌' : '✅'} serie-etats : ${verts} verts, ${rouges} rouge(s) — captures ${SHOTS}`); process.exit(rouges ? 1 : 0);
})();
