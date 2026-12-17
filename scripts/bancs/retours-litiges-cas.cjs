// ═══════════════════════════════════════════════════════════
//  BANC — « RETOURS ET LITIGES », UN CAS PAR VENTE (17 déc., choix de Julien)
//  Construit outils/retours-litiges/ (esbuild, hors paquet de prod) : la vue CasRetours nourrie par la VRAIE règle
//  (src/retoursLitigesCas.js) sur une base INVENTÉE (Vinted et eBay lus ; Leboncoin et Vestiaire jamais lus).
//  390 × 844 tactile et 1512 × 900, clair et sombre ; mesures sur data-* et nombres :
//   C un cas par identité · I litige + retour de la même vente = un cas · S les sites (logo, « pas lus ») · V « À vérifier »
//   visible · N « Remettre en stock » seulement revenu PROUVÉ avec SON N°, le geste de CET article · L la date limite LUE ·
//   G rien sans toucher · E vide / pas su · P pire cas (40 au même titre) · D design (44 px, 4,5:1, 8 mots, ni orange ni rouge).
//  Sur l'arbre d'avant (git archive) il ROUGIT : la vue n'existe pas (la construction échoue).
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
const PORT = Number(process.env.BANC_PORT) || 4798;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-retours-litiges');
const DOSSIER = path.join(os.tmpdir(), 'banc-retours-litiges-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 700) : '')); } return ok; };

function construire() {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  esbuild.buildSync({ entryPoints: [path.join(RACINE, 'outils', 'retours-litiges', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file', '.svg': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    external: ['/brands/*'], alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'silent' });
  fs.copyFileSync(path.join(RACINE, 'outils', 'retours-litiges', 'index.html'), path.join(DOSSIER, 'index.html'));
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
  const zone = document.querySelector('[data-rlc]') || document.body;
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
    if (el.closest('.n-rangee-titre')) continue;   // (17 déc.) le titre d'une annonce est une DONNÉE (pire cas : 17 mots chez eBay), pas un texte de l'app
    const b = el.getBoundingClientRect(); if (!(b.width > 0 && b.height > 0)) continue;
    const mots = t.split(/\s+/).filter((m) => /[\p{L}\d]/u.test(m)).length; if (mots > 8) r.longs.push({ t: t.slice(0, 60), mots });
  }
  for (const el of zone.querySelectorAll('button, a[href], input, [role="button"]')) {
    const b = el.getBoundingClientRect(); if (!vis(b) || el.closest('[hidden],[aria-hidden="true"]')) continue;
    if (b.width < 44 || b.height < 44) r.cibles.push({ q: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) });
  }
  const chaude = (s) => { const c = lire(s); return c && c.a > 0.5 && c.r > 180 && c.b < 110 && c.r - c.b > 90 && c.g < 190; };
  for (const el of zone.querySelectorAll('*')) { const cs = getComputedStyle(el); if ((chaude(cs.color) && el.textContent.trim()) || chaude(cs.backgroundColor)) r.couleurs.push(el.className || el.tagName); }
  const F = document.querySelector('[data-rlc]');
  r.etat = F ? F.getAttribute('data-rlc') : '';
  r.compte = F ? { n: F.getAttribute('data-rlc-n'), agir: F.getAttribute('data-rlc-agir'), averifier: F.getAttribute('data-rlc-averifier'), attente: F.getAttribute('data-rlc-attente'), anciens: F.getAttribute('data-rlc-anciens') } : null;
  r.cas = [...document.querySelectorAll('[data-rlc-cas]')].map((e) => ({ cle: e.getAttribute('data-rlc-cas'), groupe: e.getAttribute('data-rlc-groupe'), site: e.getAttribute('data-rlc-site'), num: e.getAttribute('data-rlc-num'),
    geste: e.getAttribute('data-rlc-geste'), prochain: e.getAttribute('data-rlc-prochain'), limite: e.getAttribute('data-rlc-limite'), logo: !!e.querySelector('[data-rlc-logo] .n-logo-site'),
    bouton: (e.querySelector('[data-rlc-bouton]') || { getAttribute: () => '' }).getAttribute('data-rlc-bouton'), boutons: e.querySelectorAll('[data-rlc-bouton]').length }));
  r.groupes = [...document.querySelectorAll('[data-rlc-groupe-titre]')].map((e) => e.getAttribute('data-rlc-groupe-titre'));
  r.pasLus = (document.querySelector('[data-rlc-pas-lus]') || { getAttribute: () => '' }).getAttribute('data-rlc-pas-lus');
  r.vide = !!document.querySelector('[data-rlc] .n-vide, [data-rlc] [data-n-vide]');
  r.gestes = (window.__gestes || []).slice();
  return r;
};
const TEL = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };
const ORDI = { viewport: { width: 1512, height: 900 } };
async function ouvrir(nav, opts, q) {
  const ctx = await nav.newContext(opts); const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  await pg.goto(`http://127.0.0.1:${PORT}/${q}`);
  try { await pg.waitForSelector('[data-rlc]', { timeout: 20000 }); } catch (_) {}
  await pg.waitForTimeout(500); return { ctx, pg, erreurs };
}
const toucher = async (pg, sel) => { const ok = await pg.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, sel); await pg.waitForTimeout(200); return ok; };
const design = (r, ou, quoi) => {
  dit(r.cibles.length === 0, `D ${ou} : ${quoi} — cibles ≥ 44 × 44`, r.cibles.slice(0, 6));
  dit(r.contrastes.length === 0, `D ${ou} : ${quoi} — contrastes ≥ 4,5:1`, r.contrastes.slice(0, 6));
  dit(r.longs.length === 0, `D ${ou} : ${quoi} — au plus 8 mots par bloc`, r.longs.slice(0, 6));
  dit(r.couleurs.length === 0 && r.debord <= 0, `D ${ou} : ${quoi} — ni rouge ni orange, aucun débordement`, { c: r.couleurs.slice(0, 4), d: r.debord });
};

(async () => {
  try { construire(); } catch (e) { dit(false, 'la page du banc se construit (la vue « Retours et litiges » existe)', String(e.message).slice(0, 300)); console.log(`\n${verts} verts, ${rouges} rouges`); process.exit(1); }
  const srv = await servir();
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [nomV, V] of [['390', TEL], ['1512', ORDI]]) for (const sombre of [false, true]) {
      const ou = nomV + (sombre ? ' · sombre' : ''); const th = sombre ? '&theme=dark' : '';
      console.log('── ' + ou);
      { const { ctx, pg, erreurs } = await ouvrir(nav, V, `?jeu=plein${th}`);
        const r = await pg.evaluate(MESURE); const regle = await pg.evaluate(() => window.__banc.res);
        const de = (cle) => r.cas.find((c) => c.cle === cle) || {};
        dit(r.etat === 'lu' && Number(r.compte.n) === regle.n && r.cas.length === regle.n - regle.groupes.anciens.length, `C ${ou} : un cas par identité — ${regle.n} cas (anciens repliés)`, { r: r.compte, n: regle.n });
        dit(de('vinted:4101').groupe === 'agir' && r.cas.filter((c) => c.cle === 'vinted:4101').length === 1, `I ${ou} : le litige et le retour de la même vente = UN cas`, r.cas.map((c) => c.cle));
        dit(de('ebay:R77').site === 'ebay' && de('ebay:R77').logo, `S ${ou} : eBay par SON n° de retour, son logo`, de('ebay:R77'));
        dit(r.pasLus === 'Leboncoin,Vestiaire', `S ${ou} : Leboncoin et Vestiaire, jamais lus ⇒ dits « pas lus » (rien d'inventé)`, r.pasLus);
        dit(r.cas.every((c) => c.logo), `S ${ou} : le logo de SON site sur chaque cas`);
        const av = r.cas.filter((c) => c.groupe === 'averifier').map((c) => c.cle).sort();
        dit(av.join(',') === 'sans:mail:abc,vinted:4104,vinted:4106' && r.groupes.includes('averifier'), `V ${ou} : « À vérifier » visible — à confirmer, sans identité, revenu sans N°`, av);
        dit(r.cas.filter((c) => c.bouton === 'stock').map((c) => c.cle).join(',') === 'vinted:4105', `N ${ou} : « Remettre en stock » seulement pour le revenu PROUVÉ avec SON N°`, r.cas.filter((c) => c.bouton === 'stock'));
        dit(r.cas.every((c) => c.boutons <= 1), `N ${ou} : un bouton au plus par cas`);
        dit(r.cas.filter((c) => c.geste === 'site').length >= 3 && r.cas.filter((c) => c.geste === 'site').every((c) => c.boutons === 0), `N ${ou} : un litige n'a AUCUN bouton dans la liste (la rangée ouvre le pas à pas)`, r.cas.filter((c) => c.geste === 'site'));
        dit(de('vinted:4101').limite === '2026-12-19' && de('vinted:4103').limite === '', `L ${ou} : la date limite LUE, sinon rien`, [de('vinted:4101').limite, de('vinted:4103').limite]);
        await pg.waitForTimeout(1000);
        dit(r.gestes.length === 0 && (await pg.evaluate(() => window.__gestes.length)) === 0, `G ${ou} : rien ne part sans son toucher`);
        await toucher(pg, '[data-rlc-cas="vinted:4105"] [data-rlc-bouton="stock"]');
        await toucher(pg, '[data-rlc-cas="vinted:4107"] [data-rlc-bouton="recu"]');
        await toucher(pg, '[data-rlc-cas="vinted:4102"] [data-rlc-rangee] button');
        const g = await pg.evaluate(() => window.__gestes.slice());
        dit(JSON.stringify(g) === JSON.stringify([['stock', '4105', '16'], ['recu', '4107', '18'], ['pasapas', 'v:4102', null]]), `N ${ou} : « Remettre en stock » remet CET article sous SON N° (16) ; « Reçu » note CE colis ; toucher un litige ouvre SON pas à pas`, g);
        design(r, ou, 'la liste');
        dit(erreurs.length === 0, `${ou} : aucune erreur de page`, erreurs);
        await pg.evaluate(() => window.scrollTo(0, 0));
        await pg.screenshot({ path: path.join(SHOTS, `cas-${nomV}${sombre ? '-sombre' : ''}.png`), fullPage: true });
        await ctx.close(); }
      { const { ctx, pg } = await ouvrir(nav, V, `?jeu=vide${th}`);
        const r = await pg.evaluate(MESURE);
        dit(r.etat === 'lu' && r.vide && r.cas.length === 0 && r.pasLus === 'Leboncoin,Vestiaire', `E ${ou} : aucun cas ⇒ l'état vide dit, et ce qui n'est pas lu`, { e: r.etat, v: r.vide, p: r.pasLus });
        design(r, ou, 'vide');
        await pg.screenshot({ path: path.join(SHOTS, `vide-${nomV}${sombre ? '-sombre' : ''}.png`) });
        await ctx.close(); }
      { const { ctx, pg } = await ouvrir(nav, V, `?jeu=passu${th}`);
        const r = await pg.evaluate(MESURE);
        dit(r.etat === 'passu' && r.cas.length === 0, `E ${ou} : lecture ratée ⇒ « pas su », jamais « aucun litige »`, r.etat);
        await ctx.close(); }
      { const { ctx, pg } = await ouvrir(nav, V, `?jeu=pire${th}`);
        const r = await pg.evaluate(MESURE);
        dit(r.cas.length === 40 && new Set(r.cas.map((c) => c.cle)).size === 40 && new Set(r.cas.map((c) => c.num)).size === 40, `P ${ou} : 40 litiges au MÊME titre ⇒ 40 cas, chacun SON N°`, r.cas.length);
        design(r, ou, 'pire cas');
        await pg.screenshot({ path: path.join(SHOTS, `pire-${nomV}${sombre ? '-sombre' : ''}.png`) });
        await ctx.close(); }
    }
  } finally { await nav.close(); srv.close(); try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${verts} verts, ${rouges} rouges — captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
