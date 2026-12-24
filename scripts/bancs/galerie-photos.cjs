// ═══════════════════════════════════════════════════════════
//  BANC — TOUTES LES PHOTOS D'UNE ANNONCE (23 déc. 2026, demande de Julien)
//  Monte le VRAI composant src/natif/GaleriePhotos.jsx (esbuild, avec les jetons de l'app) sur des photos INVENTÉES servies par
//  le banc (SVG numérotés ; une adresse rend 404). Largeurs : 390 (iPhone), 360×780 (Samsung), 1512 (ordinateur).
//   G1. 8 photos : 8 boutons-photos, le compteur « 1/8 » ; téléphone : 8 points (cible ≥ 44 px de haut) ; ordinateur : 8 vignettes ;
//   G2. 20 photos : compteur « 1/20 », pas de points (illisibles) ; seules la photo vue et ses voisines ont une <img> (chargement
//       paresseux) au téléphone ;
//   G3. 1 photo : « 1 photo lue », aucun point, aucune vignette ;
//   G4. une photo 404 : sa case reste (vignette « vide »), les autres photos sont intactes ;
//   G5. toucher la photo ⇒ visionneuse plein écran (portail sur <body>), compteur « 1/8 », bouton Fermer ≥ 44 px ;
//       → (ordinateur) ou glisser (téléphone) ⇒ « 2/8 » ; Échap ⇒ fermée ;
//   G6. glisser vers le bas (souris tenue) au-delà du seuil ⇒ fermée ;
//   G7. mouvement réduit ⇒ aucune animation sur la visionneuse.
//  Captures : SHOTS (défaut : dossier temporaire) — à REGARDER.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = path.join(RACINE, 'node_modules');
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || (21000 + Math.floor(Math.random() * 8000));
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-galerie-photos');
fs.mkdirSync(SHOTS, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 400) : '')); } };

const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'galerie-'));
fs.writeFileSync(path.join(OUT, 'entree.jsx'), `
import React from 'react';
import { createRoot } from 'react-dom/client';
import '${path.join(RACINE, 'src/natif/jetons.css').replace(/\\/g, '/')}';
import GaleriePhotos from '${path.join(RACINE, 'src/natif/GaleriePhotos.jsx').replace(/\\/g, '/')}';
import { ajouterTextes } from '${path.join(RACINE, 'src/i18n/index.js').replace(/\\/g, '/')}';
import fr from '${path.join(RACINE, 'src/i18n/langues/fr.js').replace(/\\/g, '/')}';
ajouterTextes({ fr });   // les textes de l'app (l'app les charge au démarrage ; le banc monte le composant seul)
const q = new URLSearchParams(location.search);
const n = Number(q.get('n') || 8), ko = q.get('ko');
const photos = Array.from({ length: n }, (_, i) => '/photo/' + (String(i) === ko ? 'absente' : i) + '.svg');
document.documentElement.setAttribute('data-theme', q.get('theme') === 'sombre' ? 'dark' : 'light');
createRoot(document.getElementById('r')).render(<div className="vrm-main" style={{ padding: 16, maxWidth: q.get('ordi') ? 560 : 'none' }}><div className="n-v4f"><GaleriePhotos photos={photos} ordi={!!q.get('ordi')}/></div></div>);
`);
esbuild.buildSync({ entryPoints: [path.join(OUT, 'entree.jsx')], bundle: true, outdir: OUT, format: 'iife', jsx: 'automatic', logLevel: 'error',
  loader: { '.js': 'jsx', '.jsx': 'jsx', '.svg': 'file', '.png': 'file', '.woff2': 'file' }, define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' }, nodePaths: [NM] });

const couleurs = ['#5B6F82', '#7A8C6E', '#8A7560', '#5E7C86', '#806A7A', '#6B7B5A'];
const svg = (i) => `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><rect width="800" height="800" fill="${couleurs[i % couleurs.length]}"/><text x="400" y="470" font-size="260" font-family="sans-serif" fill="#fff" text-anchor="middle">${i + 1}</text></svg>`;
const serveur = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/entree.css"><body style="margin:0;background:var(--n-v3-fond,#E9EAEE)"><div id="r"></div><script src="/entree.js"></script>'); return; }
  const m = u.pathname.match(/^\/photo\/(\d+)\.svg$/);
  if (m) { res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(svg(Number(m[1]))); return; }
  const f = path.join(OUT, path.basename(u.pathname));
  if (fs.existsSync(f) && /\.(js|css)$/.test(f)) { res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/css' }); res.end(fs.readFileSync(f)); return; }
  res.writeHead(404); res.end('');
});

const mesure = () => {
  const g = document.querySelector('.gp'); if (!g) return null;
  const R = (e) => { const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; };
  const pts = [...document.querySelectorAll('.gp-point')];
  return { n: Number(g.getAttribute('data-gp')), photos: g.querySelectorAll('.gp-photo').length, imgs: g.querySelectorAll('.gp-photo img').length,
    vides: g.querySelectorAll('.gp-photo [data-v4-vig="vide"]').length, compteur: (g.querySelector('.gp-compteur') || {}).textContent || '',
    une: !!g.querySelector('[data-gp-une]'), points: pts.length, point: pts[0] ? R(pts[0]) : null, vignettes: g.querySelectorAll('.gp-vignette').length,
    cadre: R(g.querySelector('.gp-cadre')), vis: !!document.querySelector('body > .gp-vis') };
};
const vis = () => { const v = document.querySelector('body > .gp-vis'); if (!v) return null; const f = v.querySelector('.gp-vis-fermer').getBoundingClientRect();
  return { compteur: v.querySelector('.gp-vis-compteur').textContent, fermer: Math.round(Math.min(f.width, f.height)), anim: getComputedStyle(v).animationName, w: Math.round(v.getBoundingClientRect().width), W: innerWidth }; };

(async () => {
  await new Promise((r) => serveur.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const tailles = [{ nom: 'iphone', w: 390, h: 844, tel: true }, { nom: 'samsung', w: 360, h: 780, tel: true }, { nom: 'ordi', w: 1512, h: 900, tel: false }];
  try {
    for (const t of tailles) {
      console.log(`\n── ${t.nom} ${t.w}×${t.h}`);
      const ctx = await nav.newContext({ viewport: { width: t.w, height: t.h }, hasTouch: t.tel, isMobile: t.tel, deviceScaleFactor: 2 });
      const p = await ctx.newPage();
      const ouvrir = async (qs) => { await p.goto(`http://127.0.0.1:${PORT}/?${qs}${t.tel ? '' : '&ordi=1'}`); await p.waitForSelector('.gp'); await p.waitForTimeout(250); return p.evaluate(mesure); };
      let m = await ouvrir('n=8');
      dit(m.photos === 8 && m.compteur === '1/8', `G1 ${t.nom} : 8 photos, compteur 1/8`, m);
      if (t.tel) dit(m.points === 8 && m.point && m.point.h >= 44 && m.point.w >= 34, `G1 ${t.nom} : 8 points, cible ${m.point && m.point.h} px`, m);
      else dit(m.vignettes === 8 && m.points === 0, `G1 ${t.nom} : 8 vignettes, aucun point`, m);
      dit(m.cadre.w > 0 && (Math.abs(m.cadre.w - m.cadre.h) <= 2 || m.cadre.h >= 300), `G1 ${t.nom} : la photo en grand (${m.cadre.w}×${m.cadre.h})`, m.cadre);
      await p.screenshot({ path: path.join(SHOTS, `${t.nom}-8.png`) });
      m = await ouvrir('n=20');
      dit(m.compteur === '1/20' && m.points === 0, `G2 ${t.nom} : 20 photos, compteur 1/20, pas de points`, m);
      if (t.tel) dit(m.imgs <= 3, `G2 ${t.nom} : chargement paresseux (${m.imgs} images montées sur 20)`, m);
      m = await ouvrir('n=1');
      dit(m.une && m.points === 0 && m.vignettes === 0, `G3 ${t.nom} : « 1 photo lue », ni point ni vignette`, m);
      await p.screenshot({ path: path.join(SHOTS, `${t.nom}-1.png`) });
      m = await ouvrir('n=8&ko=0'); await p.waitForTimeout(300); m = await p.evaluate(mesure);
      dit(m.photos === 8 && m.vides === 1, `G4 ${t.nom} : la photo 404 garde sa case (vide), les autres intactes`, m);
      await p.screenshot({ path: path.join(SHOTS, `${t.nom}-404.png`) });
      // G5 visionneuse
      await ouvrir('n=8');
      await p.click('.gp-photo[data-gp-photo="0"]'); await p.waitForSelector('body > .gp-vis'); await p.waitForTimeout(320);
      let v = await p.evaluate(vis);
      dit(v && v.compteur === '1/8' && v.fermer >= 44 && v.w === v.W, `G5 ${t.nom} : visionneuse plein écran, 1/8, Fermer ${v && v.fermer} px`, v);
      await p.screenshot({ path: path.join(SHOTS, `${t.nom}-visionneuse.png`) });
      if (t.tel) await p.evaluate(() => { const b = document.querySelector('.gp-vis-bande'); b.scrollLeft = b.clientWidth; b.dispatchEvent(new Event('scroll')); });
      else await p.keyboard.press('ArrowRight');
      await p.waitForTimeout(500);
      v = await p.evaluate(vis);
      dit(v && v.compteur === '2/8', `G5 ${t.nom} : photo suivante ⇒ 2/8`, v);
      await p.keyboard.press('Escape'); await p.waitForTimeout(400);
      dit(!(await p.evaluate(vis)), `G5 ${t.nom} : Échap ⇒ fermée`);
      // G6 glisser vers le bas
      await p.click('.gp-photo[data-gp-photo="0"]'); await p.waitForSelector('body > .gp-vis'); await p.waitForTimeout(320);
      const cx = Math.round(t.w / 2), cy = Math.round(t.h / 2);
      await p.mouse.move(cx, cy); await p.mouse.down(); for (let k = 1; k <= 10; k++) await p.mouse.move(cx, cy + k * 22); await p.mouse.up();
      await p.waitForTimeout(450);
      dit(!(await p.evaluate(vis)), `G6 ${t.nom} : glisser vers le bas ⇒ fermée`);
      await ctx.close();
    }
    // G7 mouvement réduit
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    await p.goto(`http://127.0.0.1:${PORT}/?n=8`); await p.waitForSelector('.gp');
    await p.click('.gp-photo[data-gp-photo="0"]'); await p.waitForSelector('body > .gp-vis');
    const v = await p.evaluate(vis);
    dit(v && v.anim === 'none', `G7 mouvement réduit : aucune animation (${v && v.anim})`, v);
    await ctx.close();
  } finally { await nav.close(); serveur.close(); }
  console.log(`\nCaptures : ${SHOTS}`);
  console.log(rouges ? `❌ galerie-photos : ${rouges} rouge(s), ${verts} vert(s)` : `✅ galerie-photos : ${verts} vert(s)`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
