#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════
//  Banc annonce-autonome (22 déc.) — la carte « Défaut repéré : le garder ? » (vignette + zone entourée, Garder/Retirer),
//  le prix PROPOSÉ (« Pourquoi ? » = SES ventes), « Prêt à publier » et sa seule question ; 390 px tactile et 1512 px, clair et
//  sombre ; captures dans SHOTS (regardées). Données INVENTÉES (outils/en-attente/autonome.jsx).
//  Règles jugées : rien n'entre sans « Garder » (la phrase reste « proposée » tant qu'il n'a pas touché) ; « Garder » ⇒ gardé ;
//  gardé + « Neuf » ⇒ incohérence dite ; cibles ≥ 44 px ; aucun débord ; aucune clé brute ; moins de 5 ventes datées ⇒ la phrase (22 déc. soir).
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = path.join(RACINE, 'node_modules');
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8973;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-annonce-autonome');
const DOSSIER = path.join(os.tmpdir(), 'banc-annonce-autonome-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 400) : '')); } };
function construire() {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx'); fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'en-attente', 'autonome.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error' })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'en-attente', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });
(async () => {
  await construire(); const srv = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [l, h, tact] of [[390, 844, true], [1512, 900, false]]) for (const theme of ['light', 'dark']) {
      const ctx = await nav.newContext({ viewport: { width: l, height: h }, hasTouch: tact, isMobile: tact, deviceScaleFactor: tact ? 2 : 1 });
      const p = await ctx.newPage(); const err = []; p.on('pageerror', (e) => err.push(String(e)));
      await p.goto(`http://127.0.0.1:${PORT}/?q=defaut&theme=${theme}`); await p.waitForSelector('[data-banc-pret]');
      const t = `${l}-${theme}`;
      const e0 = await p.evaluate(() => ({ n: document.querySelectorAll('[data-na-defaut]').length, proposes: document.querySelectorAll('[data-na-defaut-statut="propose"]').length,
        zone: !!document.querySelector('[data-na-defaut] .na-defaut-zone'), img: document.querySelectorAll('.na-defaut-vignette img').length,
        petits: [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length && b.getBoundingClientRect().height < 43.5).map((b) => b.textContent.trim()).slice(0, 4),
        debord: document.scrollingElement.scrollWidth - innerWidth, cles: (document.body.innerText.match(/\b[a-z][a-zA-Z0-9]*\.[a-z][a-zA-Z0-9]*\.[a-zA-Z0-9_]+\b/g) || []).slice(0, 3),   // (23 déc.) TOUTE clé brute (avant : `na.*` seulement — `atvp.champ.*` passait)
        // (23 déc.) le texte des valeurs : la police de l'app (jamais la serif par défaut) et un contraste lisible sur la carte
        valeur: (() => { const dd = document.querySelector('.na-pret-ligne dd'); const carte = document.querySelector('.na-pret'); if (!dd || !carte) return null;
          const rgb = (c) => (c.match(/[\d.]+/g) || []).slice(0, 3).map(Number); const lum = (c) => { const [r, g, b] = rgb(c).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
          let fond = getComputedStyle(carte).backgroundColor; const a = lum(getComputedStyle(dd).color), b = lum(fond); const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          return { police: getComputedStyle(dd).fontFamily, ratio: Math.round(ratio * 10) / 10 }; })(),
        prix: document.querySelector('[data-na-prix-propose]:not([data-na-prix-propose="peu"])') && document.querySelector('[data-na-prix-propose]').getAttribute('data-na-prix-propose'),
        peu: !!document.querySelector('[data-na-prix-propose="peu"]'), q: document.querySelector('[data-na-pret]').getAttribute('data-na-question') }));
      dit(e0.n === 2 && e0.proposes === 2, `${t} deux défauts PROPOSÉS, aucun gardé sans toucher`, e0);
      dit(e0.zone && e0.img === 2, `${t} chaque défaut a SA photo, la zone entourée`, e0);
      dit(!e0.petits.length, `${t} cibles ≥ 44 px`, e0.petits);
      dit(e0.debord <= 0 && !e0.cles.length && !err.length, `${t} aucun débord, aucune clé brute, aucune erreur`, { e0, err });
      dit(!!e0.valeur && !/^"?(Times|serif)/i.test(e0.valeur.police) && e0.valeur.ratio >= 4.5, `${t} les valeurs : police de l’app, contraste ≥ 4,5`, e0.valeur);
      dit(e0.prix === '50' && e0.peu, `${t} prix proposé 50 € (5 ventes datées, médiane 52) ; « Pas assez de ventes » sinon`, e0);
      dit(e0.q === 'defaut', `${t} « Prêt à publier » porte LA question du défaut`, e0.q);
      await p.screenshot({ path: path.join(SHOTS, `autonome-${t}.png`), fullPage: true });
      const c0 = await p.evaluate(() => { const c = document.querySelector('[data-na-completer]'); return c && { etat: c.getAttribute('data-na-completer'), m: c.getAttribute('data-na-manquants'), btn: !!c.querySelector('[data-na-completer-bouton]'), txt: c.innerText }; });
      dit(c0 && c0.etat === 'pret' && c0.m === 'marque,etat' && c0.btn && !/na\.completer/.test(c0.txt), `${t} « Compléter avec l’IA » PROPOSÉ (champs manquants nommés), rien de lancé seul`, c0);
      await p.click('[data-na-completer-bouton]'); await p.waitForSelector('[data-na-completer="rien"]');
      const c1 = await p.evaluate(() => !!document.querySelector('[data-na-completer="rien"] [data-na-completer-bouton]'));
      dit(!c1, `${t} après SON toucher : plus de bouton (une seule 2e requête)`, c1);
      await p.click('[data-na-defaut-garder]');
      const e1 = await p.evaluate(() => ({ garde: document.querySelectorAll('[data-na-defaut-statut="garde"]').length, inco: !!document.querySelector('[data-na-incoherence]') }));
      dit(e1.garde === 1 && !e1.inco, `${t} « Garder » ⇒ gardé (état « Très bon état » : cohérent)`, e1);
      await p.click('[data-na-defaut-retirer]');
      await ctx.close();
    }
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const p = await ctx.newPage(); await p.goto(`http://127.0.0.1:${PORT}/?q=etiquette&etat=Neuf%20avec%20%C3%A9tiquette`); await p.waitForSelector('[data-banc-pret]');
    await p.click('[data-na-defaut-garder]');
    const e2 = await p.evaluate(() => ({ inco: !!document.querySelector('[data-na-incoherence]'), q: document.querySelector('[data-na-pret]').getAttribute('data-na-question'), btn: !!document.querySelector('[data-na-q-etiquette]') }));
    dit(e2.inco, '390 gardé + « Neuf avec étiquette » ⇒ incohérence dite', e2);
    dit(e2.q === 'etiquette' && e2.btn, '390 marque/taille en doute ⇒ « Prends l’étiquette en photo »', e2);
    await p.screenshot({ path: path.join(SHOTS, 'autonome-390-etiquette-neuf.png'), fullPage: true });
    await ctx.close();
  } finally { await nav.close(); srv.close(); fs.rmSync(DOSSIER, { recursive: true, force: true }); }
  console.log(`\n${rouges ? '❌' : '✅'} banc annonce-autonome : ${verts} verts, ${rouges} rouge(s) — captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
