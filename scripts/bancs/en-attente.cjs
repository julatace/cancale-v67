// ═══════════════════════════════════════════════════════════
//  BANC — LE DOSSIER « EN ATTENTE DE PUBLICATION » (29 nov., lot en-attente)
//  Construit outils/en-attente/ (esbuild, hors paquet de prod) : src/enAttente/EnAttente.jsx nourri par les VRAIES
//  règles (src/enAttente.js) sur une base INVENTÉE (6 articles en attente, une annonce et une vente « à confirmer »).
//  Mesures (data-* et nombres) — 390 × 844 tactile et 1512 × 900, clair et sombre :
//   R. la rangée du dossier dit le bon compte (5 en attente, 2 à confirmer) ;
//   C. « À confirmer » : chaque candidate montrée (3), AUCUNE pré-choisie (rien n'est écrit avant SON toucher) ;
//      son toucher « C'est le N°214 » écrit SA réponse (oui, fiche e0banc) ; « Aucune » écrit non ;
//   P. un seul bouton plein par feuille ; aucune plaque rouge (aucun doublon ici) ;
//   A. l'article : N° en grand, « J'ai posté » ⇒ posteAt posé, le lien collé ⇒ `lien.itemId` = l'identifiant ;
//   T. cibles ≥ 44 au doigt (390) ; D. aucun débordement horizontal.
//  `--prouve` : deux mutations (la proposition ignorée par le dossier ; un 2ᵉ plein) ⇒ le banc DOIT rougir.
//  Captures : SHOTS (défaut : dossier temporaire) — regardées ; copies dans docs/design/avant-apres/en-attente-*.png.
// ═══════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8947;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-en-attente');
const DOSSIER = path.join(os.tmpdir(), 'banc-en-attente-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

function construire(mutation) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const muter = { name: 'muter', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'bouton-extension-banc.jsx') }));
    if (!mutation) return;
    b.onLoad({ filter: /src[\\/]enAttente(\.js|[\\/]EnAttente\.jsx)$/ }, (a) => {
      let s = fs.readFileSync(a.path, 'utf8');
      if (mutation === 'proposition') s = s.replace("if (aConfirmer.has(String(f.id))) return 'a-confirmer';", '');
      if (mutation === 'deux-pleins') s = s.replace("{conf.length ? <Groupe titre={tr('ea.g.aConfirmer')}", "<Bouton variante=\"plein\">x</Bouton>{conf.length ? <Groupe titre={tr('ea.g.aConfirmer')}");
      return { contents: s, loader: 'jsx' };
    });
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'en-attente', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [muter] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'en-attente', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/rest/v1/app_data') { res.writeHead(200, { 'content-type': 'application/json' }); res.end('[]'); return; }   // vignettes : rien (la page les dit absentes)
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

const MESURE = () => {
  const r = { debord: document.scrollingElement.scrollWidth - innerWidth, cibles: [] };
  const feuille = [...document.querySelectorAll('[data-ea-feuille],[data-ea-article],[data-ea-creer]')].filter((e) => e.getBoundingClientRect().height > 0).pop() || document.body;
  const dlg = feuille.closest('[role="dialog"]') || feuille;
  r.pleins = dlg.querySelectorAll('[data-n-variante="plein"]').length;
  r.rouges = document.querySelectorAll('.n-plaque[data-n-doublon], [data-doublon="1"]').length;
  for (const el of dlg.querySelectorAll('button, a[href], [role="button"], input:not([type="file"]):not([hidden]), .n-rangee[tabindex]')) {
    const b = el.getBoundingClientRect(); if (!b.width || !b.height || b.bottom < 0 || b.top > innerHeight || el.closest('[hidden],[aria-hidden="true"]')) continue;
    if (el.classList.contains('n-lu-seul')) continue;
    if (b.width < 44 || b.height < 44) r.cibles.push({ q: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) });
  }
  return r;
};

async function passe(nav, { largeur, hauteur, tactile, theme }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: tactile ? 2 : 1, colorScheme: theme });
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const nom = `${largeur}-${theme}`;
  await page.goto(`http://127.0.0.1:${PORT}/?v=plein&theme=${theme}`);
  await page.waitForSelector('[data-ea-dossier]', { timeout: 15000 });
  const tete = await page.evaluate(() => { const g = document.querySelector('[data-ea-dossier]'); return { n: g.getAttribute('data-ea-dossier'), c: g.getAttribute('data-ea-confirmer') }; });
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `annonces-${nom}.png`) });
  dit(tete.n === '5' && tete.c === '2', `${nom} R. la rangée dit 5 en attente, 2 à confirmer`, tete);
  await page.click('[data-ea-ouvrir]');
  await page.waitForSelector('[data-ea-feuille] [data-ea-g="a-confirmer"]', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(400);
  const d = await page.evaluate(() => ({ oui: document.querySelectorAll('[data-ea-oui]').length, non: document.querySelectorAll('[data-ea-non]').length,
    groupes: [...document.querySelectorAll('[data-ea-g]')].map((g) => g.getAttribute('data-ea-g')), coches: document.querySelectorAll('[data-ea-feuille] [aria-checked="true"], [data-ea-feuille] [aria-pressed="true"]').length, ecrits: (window.__ecrits || []).length }));
  const m1 = await page.evaluate(MESURE);
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `dossier-${nom}.png`) });
  dit(d.oui === 3 && d.non === 2 && d.coches === 0 && d.ecrits === 0, `${nom} C. 3 candidates, 2 « Aucune », aucune pré-choisie, rien écrit avant son toucher`, d);
  dit(d.groupes.includes('proposees') && d.groupes.includes('pas-vue') && d.groupes.includes('reconnue'), `${nom} C. groupes proposées / postés pas vus / reconnus`, d.groupes);
  dit(m1.pleins === 1 && m1.rouges === 0, `${nom} P. un seul plein dans le dossier, aucune plaque rouge`, m1);
  dit(m1.debord <= 0, `${nom} D. aucun débordement`, m1.debord);
  if (tactile) dit(!m1.cibles.length, `${nom} T. cibles ≥ 44`, m1.cibles);
  // Son toucher « C'est le N°214 » ⇒ SA réponse écrite.
  await page.click('[data-ea-oui="214"]');
  const rep = await page.evaluate(() => (window.__lireStore ? window.__lireStore('vrm_en_attente_reponses') : null));
  dit(rep && rep['annonce:5199999999'] && rep['annonce:5199999999'].choix === 'oui' && rep['annonce:5199999999'].fiche === 'e0banc', `${nom} C. son toucher écrit « oui · N°214 » pour CETTE annonce`, rep);
  await page.click('[data-ea-non="vente:888"]');
  const rep2 = await page.evaluate(() => window.__lireStore('vrm_en_attente_reponses'));
  dit(rep2 && rep2['vente:888'] && rep2['vente:888'].choix === 'non', `${nom} C. « Aucune » écrit non pour la vente`, rep2 && rep2['vente:888']);
  // L'article N°215 (posté, pas vu) : sa feuille.
  await page.click('[data-ea-fiche="215"]');
  await page.waitForSelector('[data-ea-article="215"]', { timeout: 8000 });
  await page.waitForTimeout(400);
  const m2 = await page.evaluate(MESURE);
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `article-${nom}.png`) });
  dit(m2.pleins === 1, `${nom} P. un seul plein sur l'article`, m2.pleins);
  if (tactile) dit(!m2.cibles.length, `${nom} T. cibles ≥ 44 (article)`, m2.cibles);
  await page.click('[data-ea-lien-ouvrir]');
  await page.fill('[data-ea-lien-champ] input, input[data-ea-lien-champ]', 'Regarde mon annonce https://www.vinted.fr/items/5222222222-adidas-samba?referrer=catalog').catch(async () => { await page.locator('[data-ea-lien] input').first().fill('https://www.vinted.fr/items/5222222222-adidas-samba'); });
  await page.click('[data-ea-lien-valider]');
  const f215 = await page.evaluate(() => window.__lireStore('vrm_fiches_neuves').e1banc);
  dit(f215 && f215.lien && f215.lien.itemId === '5222222222', `${nom} A. le lien collé ⇒ l'identifiant de l'annonce noté sur la fiche`, f215 && f215.lien);
  await ctx.close();
  if (erreurs.length) dit(false, `${nom} aucune erreur de page`, erreurs);
}

async function tout(mutation = null) {
  rouges = 0; verts = 0;
  await construire(mutation);
  const srv = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const theme of ['light', 'dark']) {
      await passe(nav, { largeur: 390, hauteur: 844, tactile: true, theme });
      if (!PROUVE || mutation) await passe(nav, { largeur: 1512, hauteur: 900, tactile: false, theme });
      if (PROUVE) break;
    }
  } catch (e) { dit(false, 'le banc a pu jouer', String(e.message || e).slice(0, 300)); }
  await nav.close(); srv.close();
  return rouges;
}

(async () => {
  if (PROUVE) {
    let ok = true;
    for (const mu of ['proposition', 'deux-pleins']) { const r = await tout(mu); console.log(r ? `  ✅ mutation « ${mu} » : ${r} rouge(s) — le banc sait échouer` : `  ❌ mutation « ${mu} » : aucun rouge`); if (!r) ok = false; }
    process.exit(ok ? 0 : 1);
  }
  const r = await tout();
  console.log(`\n${verts} vert(s), ${r} rouge(s) · captures : ${SHOTS}`);
  process.exit(r ? 1 : 0);
})();
