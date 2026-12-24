// ════════════════════════════════════════════════════════════════════════════
//  BANC — « TESTER L'IA » DANS L'ADMINISTRATION (22 déc. 2026, lot ia-banc-prod)
//  Le vrai composant (src/admin/BlocBancIa.jsx, avec les vraies feuilles de l'app et la palette de themeMineral) parle
//  à un petit serveur local dont `/api/ai?mode=banc` exécute la VRAIE route du banc (api/_lib/ia-banc.js `routeBancIa`),
//  sur une base en mémoire, avec la VRAIE `fournisseurGemini` branchée sur un FAUX GEMINI dans sa vraie forme HTTP
//  (scripts/ia-qualite/faux-gemini.cjs : `candidates[0].content.parts[].text`, `usageMetadata`, liste des modèles).
//  Aucune IA, aucun réseau, aucune donnée réelle (les cas du banc sont inventés).
//   S1 rien encore : « Tester l'IA », l'IA dite fermée aux clients ;
//   S2 toucher « Tester l'IA » : l'avancement (barre, modèle en cours, appels, coût) — un morceau TENU par le serveur ;
//   S3 bonnes réponses : PRÊT pour chaque modèle, coût réel, l'IA dite ouverte (modèle en service) ;
//   S4 mauvaises réponses : PAS PRÊT, cas dangereux ouverts avec l'attendu (a04 : marque attendue vide) ;
//   S5 un autre compte (403) : le bloc n'existe pas.
//  Chaque fois : aucune erreur JS, aucun débordement horizontal, la clé jamais dans la page, cibles ≥ 44 px.
//  390 px tactile et 1512 px, sombre et clair. SHOTS=dossier range les captures (à REGARDER).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const { fauxGemini } = require(path.join(RACINE, 'scripts', 'ia-qualite', 'faux-gemini.cjs'));
const { charger, PROPRIO, CLE } = require(path.join(RACINE, 'scripts', 'audit-ia-banc-prod.cjs'));
const PORT = Number(process.env.BANC_PORT) || 10987;
const SHOTS = process.env.SHOTS || '';
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
const THEMES = String(process.env.THEMES || 'sombre,clair').split(',');
let ko = 0;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 400) : ''}`); };

async function construire(theme) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-ia-admin-'));
  const main = fs.readFileSync(path.join(RACINE, 'src', 'main.jsx'), 'utf8') + '\n' + (fs.existsSync(path.join(RACINE, 'src', 'stylesApp.js')) ? fs.readFileSync(path.join(RACINE, 'src', 'stylesApp.js'), 'utf8') : '');
  const css = [...main.matchAll(/^import\s+'\.\/([^']+\.css)';/gm)].map((m) => path.join(RACINE, 'src', m[1]));
  const src = (f) => JSON.stringify(path.join(RACINE, 'src', f));
  const sombre = theme === 'sombre';
  fs.writeFileSync(path.join(dir, 'entree.jsx'), `
${css.map((c) => `import ${JSON.stringify(c)};`).join('\n')}
import React from 'react';
import {createRoot} from 'react-dom/client';
import * as TH from ${src('themeMineral.js')};
import { BlocBancIa } from ${src('admin/BlocBancIa.jsx')};
import frApp from ${src('i18n/langues/fr.js')};
import { ajouterSourceApp } from ${src('i18n/index.js')};
ajouterSourceApp(frApp);
const PAL=${sombre}?TH.MINERAL_DARK:TH.MINERAL;
const v=TH.variablesTheme(PAL,${sombre});for(const [k,x] of Object.entries(v))document.documentElement.style.setProperty(k,x);
document.documentElement.setAttribute('data-theme','${sombre ? 'dark' : 'light'}');
document.body.style.background=PAL.bg;document.body.style.color=PAL.text;document.body.style.margin='0';
const qui = new URLSearchParams(location.search).get('qui') || 'proprio';
createRoot(document.getElementById('r')).render(<main style={{maxWidth:760,margin:'0 auto',padding:'8px 16px 40px'}}><BlocBancIa entetes={() => ({ authorization: 'Bearer ' + qui })}/></main>);
`);
  await esbuild.build({ entryPoints: [path.join(dir, 'entree.jsx')], bundle: true, outdir: path.join(dir, 'out'), format: 'esm', jsx: 'automatic',
    loader: { '.js': 'jsx', '.woff2': 'empty', '.woff': 'empty', '.png': 'empty', '.svg': 'empty', '.jpg': 'empty' }, nodePaths: [NM], logLevel: 'error',
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{"MODE":"production","PROD":true,"DEV":false}' }, external: ['/fonts/*', '/images/*', '/textures/*'] });
  fs.writeFileSync(path.join(dir, 'out', 'index.html'), '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Helvetica Neue",Arial,sans-serif}</style><link rel="stylesheet" href="/entree.css"></head><body><div id="r"></div><script type="module" src="/entree.js"></script></body></html>');
  return { dir, out: path.join(dir, 'out') };
}

(async () => {
  const M = await charger(null);
  const cas = M.banc.casDuBanc();
  // L'état du serveur : la ligne du propriétaire, le jeu de réponses du faux Gemini, un morceau à TENIR.
  const ligne = { d: undefined };
  let jeu = 'bonnes', tenir = null;
  const deps = () => {
    const g = fauxGemini({ jeu, cle: CLE });
    return {
      proprietaire: async () => PROPRIO, cle: CLE, modeleService: 'gemini-2.5-flash',
      fournisseur: (d) => M.ie.fournisseurGemini(d, g), listerModeles: () => M.ie.listerModelesGemini({ cle: CLE }, g),
      lireEtat: async () => (ligne.d === undefined ? null : JSON.parse(JSON.stringify(ligne.d))),
      modifierEtat: async (mod) => { const n = mod(ligne.d === undefined ? null : JSON.parse(JSON.stringify(ligne.d))); if (n === undefined) return false; ligne.d = JSON.parse(JSON.stringify(n)); return true; },
      cas, photos: M.banc.photoDuBanc, pauseMs: 0, morceauMs: 150,
    };
  };
  let dist = null;
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
  const srv = http.createServer(async (q, r) => {
    const u = new URL(q.url, 'http://x');
    if (u.pathname === '/api/ai' && u.searchParams.get('mode') === 'banc') {
      let corps = ''; for await (const c of q) corps += c;
      const qui = String(q.headers.authorization || '').replace(/^Bearer /, '');
      const utilisateur = { id: qui === 'proprio' ? PROPRIO : '7a1e0c55-2b1d-4c3e-9f00-00000000c002' };
      const j = JSON.parse(corps || '{}');
      if (j.action === 'continuer' && tenir) await tenir.promesse;
      const x = await M.banc.routeBancIa({ utilisateur, corps: j }, deps());
      r.writeHead(x.code, { 'content-type': 'application/json' }); return r.end(JSON.stringify(x.corps));
    }
    const f = path.join(dist, u.pathname === '/' ? 'index.html' : u.pathname);
    if (!f.startsWith(dist) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
  });
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--no-sandbox', '--use-angle=swiftshader'] });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const dossiers = [];
  try {
    for (const theme of THEMES) {
      const b = await construire(theme); dist = b.out; dossiers.push(b.dir);
      for (const W of LARGEURS) {
        const tel = W < 600;
        const nom = `${W}-${theme}`;
        const ctx = await nav.newContext(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 950 } });
        const pg = await ctx.newPage();
        const erreurs = [];
        pg.on('pageerror', (e) => erreurs.push(String(e.message || e)));
        const mesurer = () => pg.evaluate((cle) => ({ cles: (document.body.innerText.match(/\b(?:bia|tp)\.[a-zA-Z.]+/g) || []).slice(0, 5), deborde: document.documentElement.scrollWidth > window.innerWidth + 1, cle: document.body.innerHTML.includes(cle),
          petits: [...document.querySelectorAll('button, summary')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height < 44; }).map((e) => e.textContent.trim().slice(0, 30)) }), CLE);
        const verifier = async (s) => { const m = await mesurer(); dit(!m.cles.length && !m.deborde && !m.cle && !m.petits.length && !erreurs.length, `${nom} ${s} : aucune clé de texte brute, rien ne déborde, la clé Google absente, cibles ≥ 44 px, aucune erreur`, JSON.stringify({ ...m, erreurs })); if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${nom}-${s}.png`), fullPage: true }); };
        // S1
        ligne.d = undefined; jeu = 'bonnes';
        await pg.goto(`http://127.0.0.1:${PORT}/`);
        await pg.waitForSelector('[data-bia="rien"]', { timeout: 15000 });
        dit(await pg.$eval('[data-bia]', (e) => e.getAttribute('data-bia-ouverte')) === 'non' && !!(await pg.$('[data-bia-lancer]:not([disabled])')), `${nom} S1 rien encore : « Tester l'IA », IA fermée aux clients`);
        await verifier('S1-rien');
        // S2 + S3
        let lacher; tenir = { promesse: new Promise((ok) => { lacher = ok; }) };
        await pg.click('[data-bia-lancer]');
        await pg.waitForSelector('[data-bia="en-cours"]', { timeout: 15000 });
        dit(!!(await pg.$('[role="progressbar"]')) && !!(await pg.$('[data-bia-arreter]')), `${nom} S2 avancement : barre, « Arrêter »`);
        await verifier('S2-en-cours');
        tenir = null; lacher();
        await pg.waitForSelector('[data-bia="rapport"]', { timeout: 120000 });
        const s3 = await pg.$$eval('[data-bia-modele]', (l) => l.map((e) => [e.getAttribute('data-bia-modele'), e.getAttribute('data-bia-verdict'), Number(e.querySelector('[data-bia-cout]').getAttribute('data-bia-cout-dollars'))]));
        dit(s3.length === 3 && s3.every((x) => x[1] === 'pret' && x[2] > 0) && await pg.$eval('[data-bia]', (e) => e.getAttribute('data-bia-ouverte')) === 'oui', `${nom} S3 bonnes réponses : PRÊT ×3, coût réel, IA ouverte`, JSON.stringify(s3));
        await verifier('S3-pret');
        // S4
        jeu = 'mauvaises';
        await pg.click('[data-bia-lancer]');
        await pg.waitForFunction(() => { const e = document.querySelector('[data-bia="rapport"] [data-bia-verdict="pas-pret"]'); return !!e; }, null, { timeout: 120000 });
        const s4 = await pg.evaluate(() => ({ verdicts: [...document.querySelectorAll('[data-bia-modele]')].map((e) => e.getAttribute('data-bia-verdict')), a04: !!document.querySelector('[data-bia-dangereux] [data-bia-cas="a04"] [data-bia-champ="marque"]'), ouverte: document.querySelector('[data-bia]').getAttribute('data-bia-ouverte') }));
        dit(s4.verdicts.length === 3 && s4.verdicts.every((v) => v === 'pas-pret') && s4.a04 && s4.ouverte === 'non', `${nom} S4 mauvaises réponses : PAS PRÊT, a04 dangereux avec l'attendu, IA refermée`, JSON.stringify(s4));
        await verifier('S4-pas-pret');
        // S5
        await pg.goto(`http://127.0.0.1:${PORT}/?qui=autre`);
        await pg.waitForTimeout(800);
        dit(!(await pg.$('[data-bia]')) && !erreurs.length, `${nom} S5 un autre compte : le bloc n'existe pas`);
        await ctx.close();
      }
    }
  } finally {
    await nav.close(); srv.close();
    for (const d of dossiers) fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(ko ? `\n❌ ia-banc-admin : ${ko} KO` : '\n✅ ia-banc-admin : tout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('ia-banc-admin : panne —', e && e.stack); process.exit(1); });
