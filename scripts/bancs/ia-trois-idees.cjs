// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC — LES CONSEILS DE L'IA (22 déc., lot ia-trois-idees) : src/iaConseils/IaConseils.jsx rendu tel quel
//  (outils/ia-trois-idees/, esbuild, hors paquet de prod) sur des données INVENTÉES. 390 px tactile et 1512 px, clair et sombre.
//   D1 faux problème de livraison ⇒ drapeau « prudence » ; D2 pression seule ⇒ « douteux » ; D3 acheteur normal ⇒ rien ;
//   L1 litige ⇒ brouillon avec le suivi, aucune promesse de remboursement ; L2 rien n'est mis dans la réponse sans SON toucher ;
//   M1 « Au meilleur moment » : un créneau, son toucher pose un moment DANS le créneau ; M2 12 ventes ⇒ aucun conseil, dit ;
//   P1 la photo nette est PROPOSÉE en premier ; P2 son « En premier » change l'ordre (rien avant) ;
//   G1 cinq façons, un résumé ; G2 rien n'est lancé sans SON toucher ; G3 son toucher lance UNE fois ;
//   V  rien ne déborde, cibles ≥ 44 px ; captures dans $SHOTS (à regarder).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = path.join(RACINE, 'node_modules');
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || (21000 + Math.floor(Math.random() * 8000));
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-ia-trois-idees');
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number), THEMES = liste('THEMES', 'clair,sombre');
fs.mkdirSync(SHOTS, { recursive: true });
let rouges = 0;
const dit = (ok, quoi, d) => { if (!ok) rouges++; console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (!ok && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 400) : '')); };

async function construire(dossier) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(dossier, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  await esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'ia-trois-idees', 'banc.jsx')], bundle: true, outfile: path.join(dossier, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file', '.svg': 'file', '.png': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error' });
  fs.copyFileSync(path.join(RACINE, 'outils', 'ia-trois-idees', 'index.html'), path.join(dossier, 'index.html'));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const servir = (dossier) => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const f = path.join(dossier, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(dossier) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

(async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ia3-banc-'));
  await construire(dossier);
  const srv = await servir(dossier);
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const L of LARGEURS) for (const T of THEMES) {
      console.log(`\n── ${L} px · ${T}`);
      const ctx = await nav.newContext({ viewport: { width: L, height: 900 }, hasTouch: L < 600, isMobile: L < 600, colorScheme: T === 'sombre' ? 'dark' : 'light' });
      const page = await ctx.newPage();
      const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message)));
      await page.goto(`http://127.0.0.1:${PORT}/?theme=${T === 'sombre' ? 'dark' : 'light'}`);
      await page.waitForSelector('[data-ia3-pg]');
      await page.waitForSelector('[data-ia3-couv]', { timeout: 8000 }).catch(() => {});
      const etat = await page.evaluate(() => ({
        d1: document.querySelector('[data-banc-conv="livraison"] [data-ia3-drapeau]')?.getAttribute('data-ia3-drapeau'),
        s1: document.querySelector('[data-banc-conv="livraison"] [data-ia3-drapeau]')?.getAttribute('data-ia3-signal'),
        d2: document.querySelector('[data-banc-conv="pression"] [data-ia3-drapeau]')?.getAttribute('data-ia3-drapeau'),
        d3: !!document.querySelector('[data-banc-conv="normal"] [data-ia3-drapeau]'),
        lit: document.querySelector('[data-ia3-brouillon]')?.textContent || '',
        mm: document.querySelector('[data-banc-mm="ok"] [data-ia3-mm]')?.getAttribute('data-ia3-mm'), nCren: document.querySelectorAll('[data-banc-mm="ok"] [data-ia3-creneau]').length,
        peu: document.querySelector('[data-banc-mm="peu"] [data-ia3-mm]')?.getAttribute('data-ia3-mm'),
        couv: document.querySelector('[data-ia3-couv]')?.getAttribute('data-ia3-couv-k'), ordre: document.querySelector('[data-banc-photos]')?.getAttribute('data-banc-photos'),
        modes: document.querySelectorAll('[data-ia3-pg-mode]').length, resume: document.querySelector('[data-ia3-pg-resume]')?.textContent || '',
        lance: window.__lance.length, reponse: window.__reponse.length, choisi: window.__choisi.length,
        largeur: document.documentElement.scrollWidth, vue: window.innerWidth,
        petits: [...document.querySelectorAll('main button, main input:not([type=checkbox])')].filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height < 43.5; }).map((b) => b.textContent || b.getAttribute('data-ia3-pg-champ')),
      }));
      dit(etat.d1 === 'prudence' && etat.s1 === 'fauxLivraison', 'D1 faux problème de livraison ⇒ prudence', etat);
      dit(etat.d2 === 'douteux', 'D2 pression seule ⇒ à vérifier', etat.d2);
      dit(!etat.d3, 'D3 acheteur normal ⇒ aucun drapeau');
      dit(etat.lit.includes('MR12345678') && /Aucun défaut/.test(etat.lit) && !/rembours/i.test(etat.lit), 'L1 brouillon : suivi, aucun défaut déclaré, aucune promesse', etat.lit.slice(0, 200));
      dit(etat.reponse === 0, 'L2 rien dans la réponse sans son toucher');
      dit(etat.mm === 'ok' && etat.nCren >= 1, 'M1 au meilleur moment : un créneau proposé');
      dit(etat.peu === 'peu', 'M2 12 ventes ⇒ aucun conseil, et c’est dit');
      dit(etat.couv === 'k2' && etat.ordre === 'k1,k2', 'P1 la photo nette est PROPOSÉE, l’ordre pas encore changé', etat);
      dit(etat.modes === 5 && /20 annonces/.test(etat.resume), 'G1 cinq façons et un résumé', etat.resume);
      dit(etat.lance === 0 && etat.choisi === 0, 'G2 rien n’est lancé ni choisi sans son toucher');
      dit(etat.largeur <= etat.vue, 'V rien ne déborde', [etat.largeur, etat.vue]);
      dit(!etat.petits.length, 'V cibles ≥ 44 px', etat.petits);
      dit(!erreurs.length, 'aucune erreur de page', erreurs);
      await page.screenshot({ path: path.join(SHOTS, `ia3-${L}-${T}.png`), fullPage: true });
      // Les gestes.
      await page.click('[data-banc-mm="ok"] [data-ia3-creneau]');
      const t = await page.evaluate(() => window.__choisi[0]);
      const d = new Date(t);
      dit(d.getDay() === 0 && d.getHours() >= 18 && d.getHours() < 21, 'M1b son toucher pose un moment DANS le créneau (dimanche 18-21 h)', String(d));
      await page.click('[data-ia3-couv-oui]');
      dit((await page.getAttribute('[data-banc-photos]', 'data-banc-photos')) === 'k2,k1', 'P2 son « En premier » met la photo nette en premier');
      await page.click('[data-ia3-litige-utiliser]');
      dit((await page.evaluate(() => window.__reponse.length)) === 1, 'L3 son toucher met le brouillon dans SA réponse (une fois)');
      await page.click('[data-ia3-pg-mode="etaler"]');
      await page.click('[data-ia3-pg-lancer]');
      dit((await page.evaluate(() => JSON.stringify(window.__lance))) === '[{"n":20,"mode":"etaler"}]', 'G3 son toucher « Lancer » lance UNE fois, le mode choisi');
      await page.screenshot({ path: path.join(SHOTS, `ia3-${L}-${T}-apres.png`), fullPage: true });
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); fs.rmSync(dossier, { recursive: true, force: true }); }
  console.log(rouges ? `\n❌ banc ia-trois-idees : ${rouges} rouge(s) — captures : ${SHOTS}` : `\n✅ banc ia-trois-idees : tout est vert — captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
