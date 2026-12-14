// ═══════════════════════════════════════════════════════════
//  BANC — PHOTOS GUIDÉES (9 déc., lot photos-guidees)
//  Julien : à la prise de photo d'un article, l'appareil de VRM montre un cadre fantôme pour chaque vue attendue, une vue à la
//  fois, le nom de la vue et « il manque : … » ; les photos reviennent dans l'ordre des vues (couverture en 1re) ; caméra refusée
//  ou absente ⇒ dit, et la photothèque proposée. Sans IA : seules les vues PRISES comptent.
//  Construit outils/en-attente/rafale.jsx (esbuild, hors paquet de prod) : la VRAIE barre, la VRAIE feuille du « + » et la VRAIE
//  feuille « Préparer mes photos » (`Creer`) avec SON appareil (src/enAttente/Rafale.jsx), sur une base INVENTÉE ; la caméra est
//  la caméra simulée de Chromium (`--use-fake-device-for-media-stream` : une mire inventée, aucune vraie photo). Mesures (data-*
//  et identité des Blob, jamais un libellé) :
//   G. l'appareil s'ouvre sur « face » (1/6), son cadre fantôme, « il manque » = les 5 vues obligatoires, une case par vue ;
//   S. chaque prise coche SA case et passe à la 1re vue pas prise ; toucher « semelle » la choisit (son cadre) ; les défauts
//      choisis prennent deux photos et restent la vue en cours ; « il manque » suit (étiquette seule à la fin) ;
//   O. « Terminer » : la grille du dossier reçoit les photos dans l'ordre des VUES (face, côté, arrière, semelle, défauts ×2),
//      PAS dans l'ordre de prise (face, semelle, côté, arrière, défauts ×2) — identité des Blob, aucune photo perdue ;
//   V. un vendeur de vêtements : ses vues (devant d'abord), aucune case « semelle » ;
//   R. caméra refusée ⇒ « refus » dit, la photothèque proposée, aucun cadre ; aucune caméra ⇒ « absente », la photothèque ;
//   U. confort : cibles ≥ 44 px, aucune page plus large que l'écran, ni orange ni violet, aucune erreur de page.
//  `--prouve` : mutations (rendu dans l'ordre de prise ; cadre retiré ; vue figée sur la 1re ; défauts dans « il manque ») ⇒ rouge.
//  Captures : SHOTS (défaut : dossier temporaire), 390 tactile clair et 1512 sombre (+ refus 390 sombre, vêtements 390) — regardées.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8967;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-photos-guidees');
const DOSSIER = path.join(os.tmpdir(), 'banc-photos-guidees-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

const MUTATIONS = {
  'ordre-prise': [/src[\\/]enAttente[\\/]Rafale\.jsx$/, 'return ordonnerPrises(guide, refListe.current).map((x) => par.get(x.cle)).filter(Boolean);', 'return refListe.current.map((x) => par.get(x.cle)).filter(Boolean);'],
  'sans-cadre': [/src[\\/]enAttente[\\/]Rafale\.jsx$/, "{g && !repli && etat === 'pret' ? <CadreFantome", "{false && g && !repli && etat === 'pret' ? <CadreFantome"],
  'vue-figee': [/src[\\/]enAttente[\\/]Rafale\.jsx$/, 'etatGuide(guide, refListe.current, refChoisie.current).enCours)', "guide[0].id)"],
  'manque-defauts': [/src[\\/]photosGuidees\.js$/, '.filter((v) => !v.facultative && !faites.has(v.id))', '.filter((v) => !faites.has(v.id))'],
};

function construire(mutation) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const plug = { name: 'banc', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'compte-bloque-banc.js') }));
    b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'bouton-extension-banc.jsx') }));
    // La mise au format est TENUE (`window.__tenir`) : la grille garde l'aperçu (le Blob de l'appareil) le temps de la mesure.
    b.onLoad({ filter: /src[\\/]enAttente[\\/]photos\.js$/ }, (a) => {
      let s = fs.readFileSync(a.path, 'utf8');
      s = s.replace('export async function preparerPhoto(', 'async function preparerPhoto0(')
        + '\nexport async function preparerPhoto(f, o) { if (window.__tenir) await window.__tenir(); return preparerPhoto0(f, o); }\n';
      return { contents: s, loader: 'js' };
    });
    if (!mutation) return;
    const [filtre, de, vers] = MUTATIONS[mutation];
    b.onLoad({ filter: filtre }, (a) => {
      const s = fs.readFileSync(a.path, 'utf8');
      if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation);
      return { contents: s.replace(de, vers), loader: /\.jsx$/.test(a.path) ? 'jsx' : 'js' };
    });
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'en-attente', 'rafale.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [plug] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'en-attente', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.startsWith('/rest/')) { res.writeHead(503); res.end(); return; }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

// Chaque Blob reçoit un numéro à sa 1re URL (l'ordre de PRISE) ; une URL dit de quel Blob elle vient.
const SUIVI_BLOBS = `(() => { const c = URL.createObjectURL.bind(URL); const num = new WeakMap(); let n = 0; window.__urlBlob = {};
  URL.createObjectURL = (b) => { const u = c(b); if (b && typeof b === 'object') { if (!num.has(b)) num.set(b, n++); window.__urlBlob[u] = num.get(b); } return u; }; })();`;
const CAMERA = { refus: `(() => { const md = navigator.mediaDevices; if (md) md.getUserMedia = async () => { const e = new Error('refusé'); e.name = 'NotAllowedError'; throw e; }; })();`,
  absente: `(() => { try { Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true }); } catch (_) {} })();` };
const ETAT = () => {
  const r = document.querySelector('[data-ea-rafale]'); if (!r) return null;
  const v = r.querySelector('[data-pg-vue]'), m = r.querySelector('[data-pg-manque]'), c = r.querySelector('[data-pg-cadre]');
  return { vue: v && v.getAttribute('data-pg-vue'), manque: m ? m.getAttribute('data-pg-manque') : null, manqueTexte: m ? m.textContent.trim() : '', cadre: c ? c.getAttribute('data-pg-cadre') : null,
    cases: [...r.querySelectorAll('[data-pg-case]')].map((x) => x.getAttribute('data-pg-case') + ':' + x.getAttribute('data-pg-prise') + (x.getAttribute('data-pg-ici') === '1' ? '*' : '')).join(' '),
    prises: Number(r.getAttribute('data-ea-prises')) };
};
const CIBLES = (sel) => { const out = []; const box = document.querySelector(sel); if (!box) return ['pas de ' + sel];
  for (const el of box.querySelectorAll('button, [role="button"], label')) { const b = el.getBoundingClientRect(); if (b.width <= 1 || b.height <= 1) continue;
    if (b.width < 43.5 || b.height < 43.5) out.push({ q: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) }); }
  return out; };
const TEINTES = (sel) => { const box = document.querySelector(sel); if (!box) return []; const out = [];
  const interdite = (rgb) => { const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(rgb || ''); if (!m) return false; const [r, g, b] = m.slice(1).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.25) return false;
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return (h >= 15 && h <= 45) || (h >= 260 && h <= 320); };
  for (const el of box.querySelectorAll('*')) { const c = getComputedStyle(el); for (const k of ['color', 'backgroundColor', 'borderTopColor', 'stroke']) if (interdite(c[k])) out.push(k + ' ' + c[k]); }
  return out.slice(0, 5); };
const toucher = (page, tactile, sel) => (tactile ? page.tap(sel, { force: true }) : page.click(sel, { force: true }));

async function ouvrirAppareil(page, tactile) {
  await page.waitForSelector('[data-nv-ouvrir]', { timeout: 15000 });
  // Le geste RÉEL (toucher le « + », puis la tuile Photos VISIBLE une fois l'île posée) ; l'île animée peut avaler un toucher
  // trop tôt : jusqu'à 3 essais, chacun jugé sur l'appareil réellement monté.
  for (let essai = 0; essai < 3; essai++) {
    if (!(await page.$('[data-nv-action="photos"]'))) await toucher(page, tactile, '[data-nv-ouvrir]');
    await page.waitForSelector('[data-nv-action="photos"]', { timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(700);
    const box = await page.evaluate(() => { const t = [...document.querySelectorAll('[data-nv-action="photos"]')].map((x) => x.getBoundingClientRect()).find((b) => b.width > 1 && b.height > 1 && b.top >= 0 && b.top < innerHeight);
      return t ? { x: t.left + t.width / 2, y: t.top + t.height / 2 } : null; });
    if (box) { if (tactile) await page.touchscreen.tap(box.x, box.y); else await page.mouse.click(box.x, box.y); }
    if (await page.waitForSelector('[data-ea-rafale]', { timeout: 4000 }).then(() => true, () => false)) return;
  }
}
async function prendre(page, tactile, n) {
  const avant = await page.evaluate(() => Number((document.querySelector('[data-ea-rafale]') || { getAttribute: () => 0 }).getAttribute('data-ea-prises')));
  await toucher(page, tactile, '[data-ea-raf-declencheur]');
  await page.waitForFunction((k) => Number(document.querySelector('[data-ea-rafale]').getAttribute('data-ea-prises')) >= k, avant + (n || 1), { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(120);
}

async function passe(nav, { largeur, hauteur, tactile, theme }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme });
  await ctx.grantPermissions(['camera']).catch(() => {});
  await ctx.addInitScript(SUIVI_BLOBS);
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const nom = `${largeur}-${theme}`;
  const shot = async (n) => { if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `${n}-${nom}.png`) }); };
  await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
  await ouvrirAppareil(page, tactile);
  await page.waitForSelector('[data-ea-rafale][data-etat="pret"]', { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(300);
  // G
  const e0 = await page.evaluate(ETAT);
  await shot('guide-face');
  dit(e0 && e0.vue === 'face' && e0.cadre === 'chaussure-face' && e0.manque === 'face,cote,arriere,semelle,etiquette' && e0.manqueTexte.length > 0
    && e0.cases === 'face:0* cote:0 arriere:0 semelle:0 etiquette:0 defauts:0', `${nom} G. ouvert sur « face », son cadre fantôme, « il manque » les 5 vues, une case par vue`, e0);
  // S
  await prendre(page, tactile);
  const e1 = await page.evaluate(ETAT);
  dit(e1.vue === 'cote' && e1.cadre === 'chaussure-cote' && e1.manque === 'cote,arriere,semelle,etiquette' && /^face:1 cote:0\*/.test(e1.cases), `${nom} S. une prise : face cochée, la vue passe à « côté »`, e1);
  await toucher(page, tactile, '[data-pg-case="semelle"]'); await page.waitForTimeout(150);
  const e2 = await page.evaluate(ETAT);
  await shot('guide-semelle');
  dit(e2.vue === 'semelle' && e2.cadre === 'semelle' && e2.prises === 1, `${nom} S. toucher « semelle » la choisit (son cadre), rien n'est pris`, e2);
  await prendre(page, tactile);
  const e3 = await page.evaluate(ETAT);
  dit(e3.vue === 'cote' && e3.manque === 'cote,arriere,etiquette' && / semelle:1 /.test(' ' + e3.cases + ' '), `${nom} S. semelle prise, retour à la 1re vue pas prise (« côté »)`, e3);
  await prendre(page, tactile); await prendre(page, tactile);
  const e4 = await page.evaluate(ETAT);
  dit(e4.vue === 'etiquette' && e4.manque === 'etiquette', `${nom} S. côté et arrière pris : il ne manque que l'étiquette`, e4);
  await toucher(page, tactile, '[data-pg-case="defauts"]'); await page.waitForTimeout(150);
  await prendre(page, tactile); await prendre(page, tactile);
  const e5 = await page.evaluate(ETAT);
  await shot('guide-defauts');
  dit(e5.vue === 'defauts' && / defauts:2\*/.test(' ' + e5.cases) && e5.manque === 'etiquette' && e5.prises === 6, `${nom} S. défauts choisis : deux photos, la vue reste « défauts », l'étiquette manque toujours`, e5);
  dit(!(await page.evaluate(CIBLES, '[data-ea-rafale]')).length, `${nom} U. commandes de l'appareil ≥ 44 px`, await page.evaluate(CIBLES, '[data-ea-rafale]'));
  dit(!(await page.evaluate(TEINTES, '[data-ea-rafale]')).length, `${nom} U. ni orange ni violet dans l'appareil`, await page.evaluate(TEINTES, '[data-ea-rafale]'));
  const plus = await page.evaluate(() => ({ debord: document.scrollingElement.scrollWidth - innerWidth, pleins: [...document.querySelectorAll('[data-ea-rafale] .ea-raf-terminer:not(.is-discret), [data-ea-rafale] .ea-raf-pilule.is-perle')].filter((x) => x.getClientRects().length).length }));
  dit(plus.debord <= 0 && plus.pleins === 0, `${nom} U. aucune largeur en trop ; le déclencheur est le seul bouton plein`, plus);
  // O
  await page.evaluate(() => { window.__portes = []; window.__tenir = () => new Promise((ok) => window.__portes.push(ok)); });
  await toucher(page, tactile, '[data-ea-raf-terminer]');
  await page.waitForFunction(() => !document.querySelector('[data-ea-rafale]'), null, { timeout: 5000 }).catch(() => {});
  await page.waitForFunction(() => document.querySelectorAll('[data-ea-grille] > .ea-tuile').length >= 6, null, { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(300);
  const ordre = await page.evaluate(() => { const g = [...document.querySelectorAll('[data-ea-grille]')].filter((x) => x.getClientRects().length).pop();
    return g ? [...g.querySelectorAll(':scope > .ea-tuile img.ea-tuile-avant')].map((i) => window.__urlBlob[i.getAttribute('src')]) : []; });
  await shot('grille');
  // Prises : face(0) semelle(1) côté(2) arrière(3) défauts(4, 5) ⇒ vues : 0 2 3 1 4 5.
  dit(ordre.join(' ') === '0 2 3 1 4 5', `${nom} O. la grille reçoit l'ordre des VUES (face en couverture), pas l'ordre de prise — aucune perdue`, ordre);
  await page.evaluate(() => { const l = window.__portes || []; window.__tenir = null; while (l.length) l.shift()(); });
  dit(!erreurs.length, `${nom} U. aucune erreur de page`, erreurs);
  await ctx.close();
}

async function passeVendeur(nav, categories, attendu, theme) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: theme });
  await ctx.grantPermissions(['camera']).catch(() => {});
  await ctx.addInitScript(`try { localStorage.setItem('vrm_je_vends', ${JSON.stringify(JSON.stringify({ choix: 'autre', categories }))}); } catch (_) {}`);
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
  await ouvrirAppareil(page, true);
  await page.waitForSelector('[data-ea-rafale][data-etat="pret"]', { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(300);
  const e = await page.evaluate(ETAT);
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `vendeur-${categories.join('-')}-390-${theme}.png`) });
  dit(e && e.vue === attendu && !/semelle/.test(e.cases) && e.cadre && e.manque && !e.manque.includes('semelle'), `390-${theme} V. vendeur ${categories.join(' + ')} : ses vues (« ${attendu} » d'abord), aucune semelle`, e);
  await ctx.close();
}

async function passeRepli(nav, cas, theme) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: theme });
  await ctx.addInitScript(CAMERA[cas]);
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
  await page.waitForSelector('[data-nv-ouvrir]', { timeout: 15000 });
  await page.tap('[data-nv-ouvrir]'); await page.waitForTimeout(450);
  await page.tap('[data-nv-action="photos"]');
  // Sans getUserMedia, la feuille ouvre la photothèque du téléphone ; avec un refus, l'appareil le dit.
  await page.waitForTimeout(800);
  const r = await page.evaluate(() => ({ repli: (document.querySelector('[data-ea-raf-repli]') || { getAttribute: () => '' }).getAttribute('data-ea-raf-repli'),
    choisir: !!document.querySelector('input[data-ea-raf-fichiers]'), cadre: !!document.querySelector('[data-pg-cadre]'), manque: !!document.querySelector('[data-pg-manque]'),
    feuille: !!document.querySelector('[data-ea-creer]'), choisirFeuille: !!document.querySelector('[data-ea-choisir]'), prise: !!document.querySelector('input[data-ea-prise]') }));
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `${cas}-390-${theme}.png`) });
  if (cas === 'refus') dit(r.repli === 'refus' && r.choisir && !r.cadre && !r.manque, `390-${theme} R. caméra refusée : dit, la photothèque proposée, aucun cadre`, r);
  else dit((r.repli === 'absente' && r.choisir) || (!r.repli && r.feuille && r.choisirFeuille && r.prise), `390-${theme} R. aucune caméra : la photothèque (ou l'appareil du téléphone) proposée, jamais un écran noir`, r);
  dit(!erreurs.length, `390-${theme} R. ${cas} : aucune erreur de page`, erreurs);
  await ctx.close();
}

(async () => {
  const serveur = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const passes = [{ largeur: 390, hauteur: 844, tactile: true, theme: 'light' }, { largeur: 1512, hauteur: 900, tactile: false, theme: 'dark' }];
  try {
    if (PROUVE) {
      let tout = true;
      for (const mut of Object.keys(MUTATIONS)) {
        await construire(mut); rouges = 0; verts = 0;
        try { await passe(nav, passes[0]); } catch (e) { rouges++; }
        console.log(rouges ? `  ✅ mutation « ${mut} » : ${rouges} rouge(s)` : `  ❌ mutation « ${mut} » : rien n'a rougi`);
        if (!rouges) tout = false;
      }
      rouges = tout ? 0 : 1;
    } else {
      await construire(null);
      console.log('Banc — photos guidées');
      for (const p of passes) await passe(nav, p);
      await passeVendeur(nav, ['vetements'], 'devant', 'light');
      await passeVendeur(nav, ['vetements', 'livres'], 'devant', 'dark');
      await passeRepli(nav, 'refus', 'dark');
      await passeRepli(nav, 'absente', 'light');
    }
  } catch (e) { rouges++; console.log('❌ ' + (e && e.stack || e)); }
  await nav.close(); serveur.close();
  try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {}
  console.log(PROUVE ? (rouges ? '\n❌ une mutation passe' : '\n✅ le banc sait échouer') : `\n${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
