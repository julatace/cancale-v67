// ═══════════════════════════════════════════════════════════
//  BANC — « PERSONNE N'A VU CETTE ANNONCE DEPUIS N JOURS → BAISSER À X € ? » (1er déc., lot baisse-notif)
//  Construit outils/baisse-proposee/ (esbuild, hors paquet de prod) : l'écran Annonces natif avec la carte en tête, nourrie par
//  les VRAIES règles (src/articles/, src/plusVue.js, src/baisseProposee.js) sur une base INVENTÉE (six annonces au même titre).
//  Mesures (data-* et nombres) — 390 × 844 tactile et 1512 × 900, clair et sombre :
//   P  la carte montre les propositions de la règle (plus vues mesurées, plancher), chacune SON prix et SON X ;
//   G  rien ne part sans son toucher ; « Baisser » et « Ne plus proposer » appellent le geste de CETTE annonce ;
//   D  cibles ≥ 44, contrastes ≥ 4,5:1, ni rouge ni orange, aucun débordement.
//  Sur l'arbre d'avant il ROUGIT (la carte n'existe pas : la construction échoue). SHOTS, BANC_PORT (4813).
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable (node_modules absent)'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 4813;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-baisse-proposee');
const DOSSIER = path.join(os.tmpdir(), 'banc-baisse-proposee-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 700) : '')); } return ok; };

function construire() {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  esbuild.buildSync({ entryPoints: [path.join(RACINE, 'outils', 'baisse-proposee', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file', '.svg': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    external: ['/brands/*'], alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'silent' });
  fs.copyFileSync(path.join(RACINE, 'outils', 'baisse-proposee', 'index.html'), path.join(DOSSIER, 'index.html'));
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
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const lire = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] == null ? 1 : p[3] }; };
  const sur = (c, f) => ({ r: c.r * c.a + f.r * (1 - c.a), g: c.g * c.a + f.g * (1 - c.a), b: c.b * c.a + f.b * (1 - c.a), a: 1 });
  const fondDe = (el) => { const pile = []; for (let e = el; e; e = e.parentElement) { const c = lire(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { pile.push(c); if (c.a >= 1) break; } } let f = { r: 255, g: 255, b: 255, a: 1 }; if (document.documentElement.getAttribute('data-theme') === 'dark') f = { r: 0, g: 0, b: 0, a: 1 }; for (const c of pile.reverse()) f = sur(c, f); return f; };
  const vis = (b) => b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight;
  const zone = document.querySelector('[data-baisse-prop]') || document.body;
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
    const b = el.getBoundingClientRect(); if (!(b.width > 0 && b.height > 0)) continue;
    const mots = t.split(/\s+/).filter((m) => /[\p{L}\d]/u.test(m)).length; if (mots > 8) r.longs.push({ t: t.slice(0, 60), mots });
  }
  for (const el of zone.querySelectorAll('button, a[href], input, [role="button"]')) {
    const b = el.getBoundingClientRect(); if (!vis(b) || el.closest('[hidden],[aria-hidden="true"]')) continue;
    if (b.width < 44 || b.height < 44) r.cibles.push({ q: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) });
  }
  const chaude = (s) => { const c = lire(s); return c && c.a > 0.5 && c.r > 180 && c.b < 110 && c.r - c.b > 90 && c.g < 190; };
  for (const el of zone.querySelectorAll('*')) { const cs = getComputedStyle(el); if ((chaude(cs.color) && el.textContent.trim()) || chaude(cs.backgroundColor)) r.couleurs.push(el.className || el.tagName); }
  r.carte = (document.querySelector('[data-baisse-prop]') || { getAttribute: () => null }).getAttribute('data-baisse-prop');
  r.lignes = [...document.querySelectorAll('[data-baisse-ligne]')].map((e) => ({ cle: e.getAttribute('data-baisse-ligne'), prix: e.getAttribute('data-baisse-prix'), vers: e.getAttribute('data-baisse-vers'), jours: e.getAttribute('data-baisse-jours'),
    baisser: !!e.querySelector('[data-baisse-baisser]') || !!(e.parentElement && e.parentElement.querySelector(`[data-baisse-baisser="${e.getAttribute('data-baisse-ligne')}"]`)) }));
  r.gestes = (window.__gestes || []).slice();
  return r;
};

const TEL = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, locale: 'fr-FR' };
const ORDI = { viewport: { width: 1512, height: 900 }, locale: 'fr-FR' };
async function ouvrir(nav, opts, q) {
  const ctx = await nav.newContext(opts); const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  await pg.goto(`http://127.0.0.1:${PORT}/${q}`);
  try { await pg.waitForSelector('[data-baisse-prop]', { timeout: 20000 }); } catch (_) {}
  if (opts.isMobile) await pg.addStyleTag({ content: ':root{--n-zone-haut:47px;--n-zone-bas:34px}' });
  await pg.waitForTimeout(700); return { ctx, pg, erreurs };
}
const toucher = async (pg, sel) => { const ok = await pg.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, sel); await pg.waitForTimeout(300); return ok; };
(async () => {
  try { construire(); } catch (e) { dit(false, 'la page du banc se construit (la carte « Baisses proposées » existe)', String(e.message).slice(0, 300)); console.log(`\n${verts} verts, ${rouges} rouges`); process.exit(1); }
  const srv = await servir();
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [nomV, V] of [['390', TEL], ['1512', ORDI]]) for (const sombre of [false, true]) {
      const ou = nomV + (sombre ? ' · sombre' : '');
      console.log('── ' + ou);
      const { ctx, pg, erreurs } = await ouvrir(nav, V, sombre ? '?theme=dark' : '');
      const r = await pg.evaluate(MESURE); const regle = await pg.evaluate(() => window.__banc.props);
      dit(regle.length === 3 && regle.map((p) => p.cle).sort().join('|') === 'vinted:111:20001|vinted:111:20002|vinted:111:20003', `P ${ou} : la règle propose 3 annonces (plus vues ; pas celle encore vue, ni la « pas su », ni celle sans plancher)`, regle);
      dit(Number(r.carte) === regle.length && r.lignes.map((l) => l.cle).join('|') === regle.map((p) => p.cle).join('|'), `P ${ou} : la carte montre CES propositions, dans l'ordre de la règle`, { r: r.lignes, regle });
      const par = Object.fromEntries(regle.map((p) => [p.cle, p]));
      dit(r.lignes.every((l) => { const p = par[l.cle]; return p && String(p.prixC) === l.prix && String(p.vouluC) === l.vers && String(p.jours) === l.jours && p.vouluC >= p.plancher; }), `P ${ou} : chaque ligne SON prix, SON X (jamais sous SON plancher), SES jours — même titre partout`, r.lignes);
      dit(par['vinted:111:20002'] && par['vinted:111:20002'].vouluC === 4400 && par['vinted:111:20001'].vouluC === 5700, `P ${ou} : 60 € −5 % ⇒ 57 € ; 45 € −5 % = 42 € remonté au prix mini 44 €`, regle);
      await pg.waitForTimeout(1500);
      dit((await pg.evaluate(() => window.__gestes.length)) === 0, `G ${ou} : rien ne part sans son toucher (à l'arrivée et 1,5 s après)`);
      const rD = await pg.evaluate(MESURE);
      dit(rD.cibles.length === 0, `D ${ou} : cibles ≥ 44 × 44`, rD.cibles.slice(0, 6));
      dit(rD.contrastes.length === 0, `D ${ou} : contrastes ≥ 4,5:1`, rD.contrastes.slice(0, 6));
      dit(rD.couleurs.length === 0 && rD.debord <= 0, `D ${ou} : ni rouge ni orange, aucun débordement`, { c: rD.couleurs.slice(0, 4), d: rD.debord });
      await pg.evaluate(() => { const e = document.querySelector('[data-baisse-prop]'); if (e) e.scrollIntoView({ block: 'start' }); }); await pg.waitForTimeout(200);
      await pg.screenshot({ path: path.join(SHOTS, `baisse-${nomV}${sombre ? '-sombre' : ''}.png`) });
      await toucher(pg, '[data-baisse-baisser="vinted:111:20002"]');
      await toucher(pg, '[data-baisse-jamais="vinted:111:20003"]');
      const g = await pg.evaluate(() => window.__gestes.slice());
      dit(JSON.stringify(g) === JSON.stringify([['baisser', 'vinted:111:20002', 4400], ['jamais', 'vinted:111:20003']]), `G ${ou} : « Baisser à 44 € » et « Ne plus proposer » appellent le geste de CETTE annonce`, g);
      const r2 = await pg.evaluate(MESURE);
      dit(r2.lignes.length === 2 && !r2.lignes.some((l) => l.cle === 'vinted:111:20003'), `G ${ou} : « Ne plus proposer » retire CETTE annonce, les autres restent`, r2.lignes);
      dit(erreurs.length === 0, `${ou} : aucune erreur de page`, erreurs);
      await ctx.close();
    }
    // (1er déc., agir-connecte-partout) Extension PAS connectée à ce compte : « Baisser » éteint d'avance (estompé, inerte),
    // la ligne courte sous lui ; « Ne plus proposer » (aucun geste vers Vinted) reste permis.
    for (const [nomV, V, sombre] of [['390', TEL, false], ['1512', ORDI, true]]) {
      const ou = nomV + (sombre ? ' · sombre' : '') + ' · pas connectée';
      console.log('── ' + ou);
      const { ctx, pg, erreurs } = await ouvrir(nav, V, '?porte=non' + (sombre ? '&theme=dark' : ''));
      const e = await pg.evaluate(() => [...document.querySelectorAll('[data-baisse-baisser]')].map((b) => { const bloc = b.closest('.n-bouton-bloc'); const r = bloc && bloc.querySelector('[data-n-raison]');
        return { agir: b.getAttribute('data-agir'), ok: b.getAttribute('data-baisse-ok'), op: Number(getComputedStyle(b).opacity), aria: b.getAttribute('aria-disabled') || (b.disabled ? 'disabled' : ''), ligne: r ? r.textContent.trim() : '' }; }));
      const court = 'Extension pas connectée sur ce compte';
      dit(e.length === 3 && e.every((x) => x.agir === 'lecture' && x.ok === '0' && x.op < 0.6 && x.ligne === court), `A ${ou} : chaque « Baisser » éteint d'avance (estompé) avec LA ligne courte`, e);
      await pg.evaluate(() => { const x = document.querySelector('[data-baisse-prop]'); if (x) x.scrollIntoView({ block: 'start' }); }); await pg.waitForTimeout(200);
      await pg.screenshot({ path: path.join(SHOTS, `baisse-${nomV}${sombre ? '-sombre' : ''}-pas-connectee.png`) });
      await toucher(pg, '[data-baisse-baisser="vinted:111:20002"]');
      await toucher(pg, '[data-baisse-jamais="vinted:111:20003"]');
      const g = await pg.evaluate(() => window.__gestes.slice());
      dit(JSON.stringify(g) === JSON.stringify([['jamais', 'vinted:111:20003']]), `A ${ou} : toucher « Baisser » ne fait RIEN partir ; « Ne plus proposer » reste permis`, g);
      dit(erreurs.length === 0, `${ou} : aucune erreur de page`, erreurs);
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${verts} verts, ${rouges} rouges — captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
