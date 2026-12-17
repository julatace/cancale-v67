// ════════════════════════════════════════════════════════════════════════════
//  BANC — L'ÎLE NE COUVRE JAMAIS LA LIGNE D'ALERTE (17 déc., finitions — audit UX #26)
//
//  Vu en capture (Aujourd'hui, 1512, sombre) : « Mis à jour à 09:32 » (l'île de src/VeilleTempsReel.jsx) se posait en plein
//  milieu de la ligne « 1 alerte » (src/aujourdhui/AlertesGroupees.jsx, `data-v2-bloc="alertes"`), en tête de page à
//  l'ordinateur. Règle : une bande de l'écran posée dans la bande de l'île, qui court sous son centre, la fait DESCENDRE
//  juste sous elle (comme le grand titre, `libre` de src/natif/Ile.jsx) ; sans bande, l'île reste à sa place.
//
//  Le vrai `Ile.jsx` / `ile.js` / `natif.css`, montés seuls (esbuild), dans une page imitée : barre latérale à l'ordinateur,
//  `.vrm-main`, la ligne d'alerte en tête. Mesures :
//    A1 (1512 et 390) l'île ouverte ne chevauche pas la ligne d'alerte (rectangles disjoints) ;
//    A2 (1512 et 390) sans ligne d'alerte, l'île reste en haut (son haut ne bouge pas : rien d'autre ne change) ;
//    A3 l'île reste centrée sur la zone de contenu.
//  `SHOTS=dossier`. Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = process.env.BANC_RACINE || path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules'), path.join(__dirname, '..', '..', 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable (node_modules absent)'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8796;
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d != null ? '  → ' + JSON.stringify(d).slice(0, 400) : '')); } };

async function construire() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ile-sous-alerte-'));
  const out = path.join(dir, 'out'); fs.mkdirSync(out);
  const S = (f) => JSON.stringify(path.join(RACINE, 'src', ...f.split('/')));
  fs.writeFileSync(path.join(dir, 'entree.jsx'), `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { Ile } from ${S('natif/Ile.jsx')};
import { montrerIle } from ${S('natif/ile.js')};
import { ajouterSourceApp } from ${S('i18n/index.js')};
import frApp from ${S('i18n/langues/fr.js')};
ajouterSourceApp(frApp);
window.__montrer = () => montrerIle({ cle: 'temps-reel-neuf', sorte: 'info', compact: true, icone: 'check', t1: 'Mis à jour à 09:32', duree: 60000 });
function Coque() {
  const alerte = new URLSearchParams(location.search).get('alerte') !== '0';
  return <div className="coque">
    <aside className="lat"/>
    <main className="vrm-main">
      {alerte ? <div className="n-groupe" data-v2-bloc="alertes"><div className="ligne alerte">1 alerte</div></div> : null}
      <p className="hello">Bonjour · jeudi 17 décembre</p>
      <h1>Aujourd’hui</h1>
      {Array.from({ length: 8 }, (_, i) => <p key={i} className="ligne">N°{12 + i} · Nike Air Max 90 · 42</p>)}
    </main>
    <Ile/>
  </div>;
}
createRoot(document.getElementById('r')).render(<Coque/>);
`);
  await esbuild.build({ entryPoints: [path.join(dir, 'entree.jsx')], bundle: true, outdir: out, format: 'esm', jsx: 'automatic', external: ['/brands/*'],
    loader: { '.js': 'jsx', '.svg': 'dataurl', '.png': 'dataurl', '.woff2': 'dataurl' }, nodePaths: [NM], logLevel: 'error', define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{"MODE":"production","PROD":true,"DEV":false}' } });
  const natif = ['jetons.css', 'natif.css', 'ile.css'].map((f) => path.join(RACINE, 'src', 'natif', f)).filter((f) => fs.existsSync(f));
  natif.forEach((f, i) => fs.copyFileSync(f, path.join(out, `natif${i}.css`)));
  fs.writeFileSync(path.join(out, 'index.html'), `<!doctype html><html lang="fr" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">${natif.map((f, i) => `<link rel="stylesheet" href="/natif${i}.css">`).join('')}${fs.existsSync(path.join(out, 'entree.css')) ? '<link rel="stylesheet" href="/entree.css">' : ''}
<style>body{margin:0;font-family:-apple-system,system-ui,sans-serif;background:#0B0B0D;color:#F2F4F6}
.lat{display:none}main{padding:67px 22px 20px}h1{margin:0 0 12px;font-size:34px}.hello{margin:24px 0 4px;font-size:13px}
.ligne{margin:0 0 8px;padding:14px 16px;border-radius:16px;background:#17171A}.alerte{min-height:18px}
@media (min-width:1024px){.lat{display:block;position:fixed;left:0;top:0;bottom:0;width:240px;background:#17171A}main{margin-left:240px;padding:14px 48px 20px}}</style></head><body><div id="r"></div><script type="module" src="/entree.js"></script></body></html>`);
  return out;
}

(async () => {
  const out = await construire();
  const srv = http.createServer((q, r) => { const f = path.join(out, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(200, { 'content-type': 'text/html' }); r.end(fs.readFileSync(path.join(out, 'index.html'))); return; } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html' }); r.end(fs.readFileSync(f)); });
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const mesurer = async (W, alerte) => {
    const tel = W < 600;
    const ctx = await nav.newContext({ viewport: { width: W, height: tel ? 844 : 950 }, colorScheme: 'dark', ...(tel ? { isMobile: true, hasTouch: true } : {}) });
    const pg = await ctx.newPage();
    try {
      await pg.goto(`http://127.0.0.1:${PORT}/?alerte=${alerte ? 1 : 0}`);
      await pg.waitForSelector('.n-ile-zone', { state: 'attached', timeout: 8000 });
      await pg.evaluate(() => window.__montrer());
      await pg.waitForFunction(() => { const e = document.querySelector('.n-ile'); return e && e.getAttribute('data-n-ile-phase') === 'ouvert'; }, null, { timeout: 8000 });
      await pg.waitForTimeout(900);
      const m = await pg.evaluate(() => {
        const b = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right) }; };
        return { ile: b(document.querySelector('.n-ile')), alerte: b(document.querySelector('[data-v2-bloc="alertes"]')), main: b(document.querySelector('.vrm-main')) };
      });
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `ile-${W}-${alerte ? 'alerte' : 'sans'}.png`) });
      return m;
    } finally { await ctx.close(); }
  };
  for (const W of [1512, 390]) {
    try {
      const a = await mesurer(W, true), s = await mesurer(W, false);
      const chevauche = a.ile && a.alerte && a.ile.t < a.alerte.b && a.ile.b > a.alerte.t && a.ile.l < a.alerte.r && a.ile.r > a.alerte.l;
      dit(a.ile && !chevauche, `A1 ${W} : l'île ne couvre pas la ligne d'alerte (île ${a.ile && a.ile.t}–${a.ile && a.ile.b}, alerte ${a.alerte && a.alerte.t}–${a.alerte && a.alerte.b})`, a);
      dit(s.ile && s.ile.t <= 14 + 1, `A2 ${W} : sans ligne d'alerte, l'île reste en haut (haut ${s.ile && s.ile.t})`, s);
      const cIle = a.ile ? (a.ile.l + a.ile.r) / 2 : 0, cMain = (W >= 1024 ? 240 + W : W) / 2;
      dit(a.ile && Math.abs(cIle - cMain) <= 2, `A3 ${W} : l'île reste centrée sur la zone de contenu (${cIle} / ${cMain})`, a);
    } catch (e) { dit(false, `${W} : banc interrompu`, String(e.message || e).slice(0, 200)); }
  }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} ile-sous-alerte : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
