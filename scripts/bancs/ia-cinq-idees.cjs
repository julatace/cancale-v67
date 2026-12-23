// ═══════════════════════════════════════════════════════════
//  BANC — LES CINQ IDÉES DU 22 DÉC. (src/iaCinq/IaCinq.jsx)
//  Construit outils/ia-cinq-idees/ (esbuild, hors paquet de prod) : chaque pièce nourrie par les VRAIES règles sur des données
//  INVENTÉES. 390 × 844 tactile et 1512 × 900, clair et sombre. Mesures (data-* et nombres, jamais un libellé) :
//   A  rien ne part à l'arrivée ; le réglage « Format de colis » : « le plus petit » par défaut, SON toucher range « moi » ;
//   F  le format est PROPOSÉ sans question (aucun bouton dans la pièce) ;
//   V  la photo manquante est BLOQUANTE, le reste averti ; « Corriger » applique la correction de CETTE ligne ;
//   R  deux annonces à relancer, chacune SON diagnostic (prix démontré / photos) ; « Ajuster le prix » seulement pour la cause prix ;
//   D  deux groupes (même photo, même marque VRM) ; L  le lot au prix de la règle ; porte fermée ⇒ boutons éteints, rien ne part ;
//   M  la preuve de la remise apprise ; design : cibles ≥ 44, contrastes ≥ 4,5:1, ≤ 8 mots par bloc, aucun débordement, ni orange ni rouge.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable (node_modules absent)'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));   // les adresses de public/ (/brands/*) restent externes, la même règle pour tous les bancs
const PORT = Number(process.env.BANC_PORT) || 4811;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-ia-cinq-idees');
const DOSSIER = path.join(os.tmpdir(), 'banc-ia-cinq-idees-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 700) : '')); } return ok; };

function construire() {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  esbuild.buildSync({ entryPoints: [path.join(RACINE, 'outils', 'ia-cinq-idees', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file', '.svg': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    external: ['/brands/*'], alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'silent' });
  fs.copyFileSync(path.join(RACINE, 'outils', 'ia-cinq-idees', 'index.html'), path.join(DOSSIER, 'index.html'));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const ph = /^\/photo\/(\d+)\.svg$/.exec(u);
  if (ph) { const i = Number(ph[1]); res.writeHead(200, { 'content-type': 'image/svg+xml' });
    res.end(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="hsl(${(i * 47) % 360},18%,62%)"/><ellipse cx="150" cy="190" rx="110" ry="46" fill="hsl(${(i * 47 + 180) % 360},20%,40%)"/></svg>`); return; }
  if (/^\/brands\//.test(u)) { const f = path.join(RACINE, 'public', u); res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(fs.existsSync(f) ? fs.readFileSync(f) : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5"/></svg>'); return; }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); }); s.listen(PORT, () => ok(s)); });

const MESURE = () => {
  const lire = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] == null ? 1 : p[3] }; };
  const lum = (c) => { const k = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * k(c.r) + 0.7152 * k(c.g) + 0.0722 * k(c.b); };   // luminance relative (WCAG)
  const sur = (c, f) => ({ r: c.r * c.a + f.r * (1 - c.a), g: c.g * c.a + f.g * (1 - c.a), b: c.b * c.a + f.b * (1 - c.a), a: 1 });
  const fondDe = (el) => { const pile = []; for (let e = el; e; e = e.parentElement) { const c = lire(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { pile.push(c); if (c.a >= 1) break; } } let f = { r: 255, g: 255, b: 255, a: 1 }; if (document.documentElement.getAttribute('data-theme') === 'dark') f = { r: 0, g: 0, b: 0, a: 1 }; for (const c of pile.reverse()) f = sur(c, f); return f; };
  const vis = (b) => b.width > 0 && b.height > 0;   // toute la page (les pièces s’empilent sous le pli)
  const zone = document.querySelector('[data-ia5-banc]') || document.body;
  const r = { contrastes: [], cibles: [], couleurs: [], longs: [], debord: document.scrollingElement.scrollWidth - innerWidth };
  const w = document.createTreeWalker(zone, NodeFilter.SHOW_TEXT);
  for (let t = w.nextNode(); t; t = w.nextNode()) {
    const el = t.parentElement; if (!t.nodeValue.trim() || !el) continue; const cs = getComputedStyle(el); const b = el.getBoundingClientRect();
    if (cs.visibility === 'hidden' || !vis(b) || el.closest('[aria-hidden="true"],[hidden]')) continue;
    const c = lire(cs.color); if (!c) continue; const fd = fondDe(el); const x = sur({ ...c, a: c.a * Number(cs.opacity || 1) }, fd); const L1 = lum(x), L2 = lum(fd); const k = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    if (k < 4.5) r.contrastes.push({ t: t.nodeValue.trim().slice(0, 30), k: Math.round(k * 100) / 100 });
  }
  // Un bloc = un élément feuille de texte (rangée, bouton, phrase) : au plus 8 mots visibles (« trop de texte », 23 nov.).
  for (const el of zone.querySelectorAll('*')) {
    if (el.children.length && [...el.children].some((c) => c.textContent.trim())) continue;
    const t = (el.textContent || '').trim(); if (!t || el.closest('[aria-hidden="true"],[hidden]')) continue;
    if (el.closest('.n-rangee-titre')) continue;
    if (el.closest('details:not([open]) > :not(summary)')) continue;   // « Pourquoi ? » replié : pas à l'écran (src/natif/Actions.jsx)   // (17 déc.) le titre d'une annonce est une DONNÉE (pire cas : 17 mots chez eBay), pas un texte de l'app
    const b = el.getBoundingClientRect(); if (!(b.width > 0 && b.height > 0)) continue;
    const mots = t.split(/\s+/).filter((m) => /[\p{L}\d]/u.test(m)).length; if (mots > 8) r.longs.push({ t: t.slice(0, 60), mots });
  }
  for (const el of zone.querySelectorAll('button, a[href], input, [role="button"]')) {
    const b = el.getBoundingClientRect(); if (!vis(b) || el.closest('[hidden],[aria-hidden="true"]')) continue;
    if (b.width < 44 || b.height < 44) r.cibles.push({ q: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) });
  }
  const chaude = (s) => { const c = lire(s); return c && c.a > 0.5 && c.r > 180 && c.b < 110 && c.r - c.b > 90 && c.g < 190; };
  for (const el of zone.querySelectorAll('*')) { const cs = getComputedStyle(el); if ((chaude(cs.color) && el.textContent.trim()) || chaude(cs.backgroundColor)) r.couleurs.push(el.className || el.tagName); }
  for (const el of zone.querySelectorAll('*')) { const cs = getComputedStyle(el); if ((chaude(cs.color) && el.textContent.trim()) || chaude(cs.backgroundColor)) r.couleurs.push(el.className || el.tagName); }
  const A = (s, a) => [...document.querySelectorAll(s)].map((e) => e.getAttribute(a));
  r.formatMode = A('[data-ia5-format-reglage]', 'data-ia5-format-reglage')[0] || (document.querySelector('[data-ia5-format-etat]') || { getAttribute: () => '' }).getAttribute('data-ia5-format-etat');
  r.formatBoutons = document.querySelectorAll('[data-banc="format"] button, [data-banc="format"] [role="radio"]').length;
  r.format = A('[data-ia5-format]', 'data-ia5-format');
  r.problemes = [...document.querySelectorAll('[data-ia5-probleme]')].map((e) => e.getAttribute('data-ia5-probleme') + ':' + e.getAttribute('data-ia5-niveau'));
  r.diagnostics = A('[data-ia5-diagnostic]', 'data-ia5-diagnostic');
  r.ajuster = document.querySelectorAll('[data-ia5-ajuster]').length;
  r.doublons = A('[data-ia5-doublon]', 'data-ia5-sur');
  r.lots = A('[data-ia5-lot]', 'data-ia5-lot-prix');
  r.remise = (document.querySelector('[data-ia5-remise]') || { getAttribute: () => '' }).getAttribute('data-ia5-remise-taux');
  r.preuves = A('[data-ia5-remise-preuve]', 'data-ia5-remise-preuve');
  r.gestes = (window.__gestes || []).slice();
  return r;
};
const TEL = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };
const ORDI = { viewport: { width: 1512, height: 900 } };
async function ouvrir(nav, opts, q) {
  const ctx = await nav.newContext(opts); const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  await pg.goto(`http://127.0.0.1:${PORT}/${q}`);
  try { await pg.waitForSelector('[data-ia5-banc]', { timeout: 20000 }); } catch (_) {}
  await pg.waitForTimeout(600); return { ctx, pg, erreurs };
}
const clic = (pg, sel) => pg.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const b = e.matches('button,[role="button"],[role="radio"],input') ? e : e.querySelector('button,[role="button"],[role="radio"],input') || e; b.click(); return true; }, sel);
(async () => {
  construire();
  const srv = await servir();
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [nomV, V] of [['390', TEL], ['1512', ORDI]]) for (const sombre of [false, true]) {
      const suf = `${nomV}${sombre ? '-sombre' : ''}`;
      console.log(`— ${suf}`);
      { const { ctx, pg, erreurs } = await ouvrir(nav, V, `?${sombre ? 'theme=dark' : ''}`);
        const r = await pg.evaluate(MESURE);
        await pg.screenshot({ path: path.join(SHOTS, `ia5-${suf}.png`), fullPage: true });
        dit(!erreurs.length, 'aucune erreur de page', erreurs);
        dit(r.gestes.length === 0, 'A rien ne part à l’arrivée', r.gestes);
        dit(r.formatMode === 'plus_petit', 'A le réglage : « le plus petit » par défaut', r.formatMode);
        dit(r.formatBoutons === 0 && r.format.join() === 'petit', 'F le format proposé (petit) sans aucune question', r);
        dit(r.problemes.includes('photo_manquante:bloquant') && r.problemes.filter((p) => /bloquant$/.test(p)).every((p) => /^(photo_manquante|champ_manquant|prix_manquant)/.test(p)) && r.problemes.some((p) => p === 'coordonnees:avertissement') && r.problemes.some((p) => p === 'majuscules:avertissement'), 'V photo manquante bloquante, le reste averti', r.problemes);
        dit(r.diagnostics.join() === 'prix,photos' && r.ajuster === 1, 'R chaque annonce SON diagnostic ; « Ajuster le prix » pour la cause prix seulement', r);
        dit(r.doublons.join() === '1,1', 'D deux groupes sûrs (photo, marque VRM)', r.doublons);
        dit(r.lots.join() === '9000', 'L le lot au prix de la règle (100 € − 10 %)', r.lots);
        dit(r.remise === '10' && r.preuves.join() === '10,15', 'M la remise apprise et SA preuve (10 % suffit)', r);
        dit(!r.contrastes.length, 'contrastes ≥ 4,5:1', r.contrastes);
        dit(!r.cibles.length, 'cibles ≥ 44 px', r.cibles);
        dit(!r.longs.length, 'au plus 8 mots par bloc visible', r.longs);
        dit(r.debord <= 0, 'aucun débordement horizontal', r.debord);
        dit(!r.couleurs.length, 'ni orange ni rouge', r.couleurs.slice(0, 5));
        // Les gestes, chacun SON toucher.
        await clic(pg, '[data-ia5-format-mode="moi"]'); await pg.waitForTimeout(150);
        const n0 = (await pg.evaluate(MESURE)).problemes.length;
        await clic(pg, '[data-ia5-probleme="majuscules"] [data-ia5-corriger]'); await pg.waitForTimeout(200);
        await clic(pg, '[data-ia5-ajuster]'); await clic(pg, '[data-ia5-lot] button');
        const r2 = await pg.evaluate(MESURE);
        dit(r2.gestes.some((g) => g.k === 'reglage' && g.x === 'moi'), 'A SON toucher range « je choisis »', r2.gestes);
        dit(r2.gestes.some((g) => g.k === 'corriger') && !r2.problemes.some((p) => /^majuscules/.test(p)) && r2.problemes.length === n0 - 1, 'V « Corriger » applique la correction de CETTE ligne', r2.problemes);
        dit(r2.gestes.some((g) => g.k === 'prix') && r2.gestes.some((g) => g.k === 'lot'), 'R/L les gestes partent sur SON toucher', r2.gestes);
        await ctx.close(); }
      { const { ctx, pg } = await ouvrir(nav, V, `?porte=non${sombre ? '&theme=dark' : ''}`);
        await clic(pg, '[data-ia5-lot] button'); await clic(pg, '[data-ia5-ajuster]'); await pg.waitForTimeout(150);
        const r = await pg.evaluate(MESURE);
        await pg.screenshot({ path: path.join(SHOTS, `ia5-porte-fermee-${suf}.png`), fullPage: true });
        dit(!r.gestes.some((g) => g.k === 'lot' || g.k === 'prix' || g.k === 'valider'), 'porte fermée : rien ne part', r.gestes);
        await ctx.close(); }
    }
  } finally { await nav.close(); srv.close(); try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${rouges ? '❌' : '✅'} banc ia-cinq-idees : ${verts} verts, ${rouges} rouge(s) — captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
