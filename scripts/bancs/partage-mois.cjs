// ═══════════════════════════════════════════════════════════
//  BANC — « PARTAGER MON MOIS » (17 déc., choix de Julien)
//  Construit outils/partage-mois/ (esbuild, hors paquet de prod) : la feuille PartagerMois ouverte sur une vue d'Argent INVENTÉE
//  (la forme de `ArgentMoisV2`). 390 × 844 tactile et 1512 × 900, clair et sombre. Mesures (data-* et pixels de l'image) :
//   M les nombres de la vue · S les sites dans l'ordre fixe · I l'image fabriquée (1080 × 1350), aucune couleur chaude ·
//   P « Pourcentages » : aucun montant · W partage du fichier PNG, sinon téléchargement · X pire cas, un seul site · E vide ·
//   D design de la feuille. Les images produites sont ÉCRITES dans SHOTS (à regarder).
//  Sur l'arbre d'avant (git archive) il ROUGIT : la feuille n'existe pas (la construction échoue).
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
const PORT = Number(process.env.BANC_PORT) || 4799;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-partage-mois');
const DOSSIER = path.join(os.tmpdir(), 'banc-partage-mois-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 700) : '')); } return ok; };

function construire() {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  esbuild.buildSync({ entryPoints: [path.join(RACINE, 'outils', 'partage-mois', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file', '.svg': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    external: ['/brands/*'], alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'silent' });
  fs.copyFileSync(path.join(RACINE, 'outils', 'partage-mois', 'index.html'), path.join(DOSSIER, 'index.html'));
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
  const zone = document.querySelector('[data-partage]') || document.body;
  const r = { contrastes: [], cibles: [], couleurs: [], longs: [], debord: document.scrollingElement.scrollWidth - innerWidth };
  // (17 déc.) L'aperçu de l'image TIENT dans sa feuille (la feuille est dans un portail : sans SES styles, l'image sortait à 1080 px).
  { const im = document.querySelector('[data-partage-image]'), fe = im && im.closest('.n-feuille, [role="dialog"]'); if (im && fe) { const a = im.getBoundingClientRect(), f = fe.getBoundingClientRect(); r.imageDeborde = Math.round(Math.max(a.right - f.right, f.left - a.left, 0)); r.imageLarge = Math.round(a.width); } }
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
  const F = document.querySelector('[data-partage]');
  r.etat = F ? F.getAttribute('data-partage') : '';
  const Z = document.querySelector('.n-partage');
  try { r.textes = Z ? JSON.parse(Z.getAttribute('data-partage-textes') || 'null') : null; } catch (_) { r.textes = null; }
  r.d = Z ? { mode: Z.getAttribute('data-partage-mode'), vendu: Z.getAttribute('data-partage-vendu'), n: Z.getAttribute('data-partage-n'), benef: Z.getAttribute('data-partage-benef'), sites: Z.getAttribute('data-partage-sites') } : null;
  const I = document.querySelector('[data-partage-image]');
  r.image = I ? { w: I.naturalWidth, h: I.naturalHeight, ok: I.complete } : null;
  r.pleins = [...document.querySelectorAll('[data-n-variante="plein"]')].filter((e) => e.getBoundingClientRect().width > 0).length;
  return r;
};
// L'IMAGE elle-même : relue en pixels (couleurs chaudes, contraste du texte impossible à lire dans le DOM) et rendue en PNG.
const PIXELS = async () => {
  const I = document.querySelector('[data-partage-image]'); if (!I) return null;
  const c = document.createElement('canvas'); c.width = I.naturalWidth; c.height = I.naturalHeight; const x = c.getContext('2d'); x.drawImage(I, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data; let chauds = 0, colores = 0, encre = 0;
  for (let i = 0; i < d.length; i += 16) { const r = d[i], g = d[i + 1], b = d[i + 2]; const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx - mn > 40) { colores++; if (r > 150 && r - b > 60 && g < r) chauds++; } if (mx < 60 || mn > 230) encre++; }
  return { chauds, colores, encre, png: c.toDataURL('image/png') };
};
// (17 déc., retour du coordinateur : « 1124,50 € » sans espace) Ce qui est ÉCRIT sur l'image : chaque montant et chaque
// pourcentage par la fonction de l'app (milliers groupés), l'espace VISIBLE (U+00A0 ; l'espace fine U+202F disparaît à 64 px).
const NB = '\u00a0';
function chiffresImage(r, ou, quoi, attendus) {
  const t = Array.isArray(r.textes) ? r.textes : null;
  const nombres = t ? t.filter((x) => /[€%]/.test(x)) : [];
  const fautes = nombres.filter((x) => /\d{4}/.test(x) || /[\u202f\u2009]/.test(x) || /\d \d{3}(?!\d)/.test(x));
  const manquent = t ? attendus.filter((a) => !t.some((x) => x.includes(a))) : attendus;
  dit(t && nombres.length > 0 && fautes.length === 0 && manquent.length === 0, `F ${ou} : ${quoi} — chaque nombre de l’image formaté par l’app, milliers groupés par une espace visible`, { fautes: fautes.slice(0, 4), manquent, vus: nombres.slice(0, 6) });
}
const TEL = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };
const ORDI = { viewport: { width: 1512, height: 900 } };
async function ouvrir(nav, opts, q) {
  const ctx = await nav.newContext({ ...opts, acceptDownloads: true }); const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  await pg.goto(`http://127.0.0.1:${PORT}/${q}`);
  try { await pg.waitForSelector('[data-partage]', { timeout: 20000 }); } catch (_) {}
  try { await pg.waitForSelector('[data-partage-image]', { timeout: 6000 }); } catch (_) {}
  await pg.waitForTimeout(700); return { ctx, pg, erreurs };
}
const toucher = async (pg, sel) => { const ok = await pg.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, sel); await pg.waitForTimeout(500); return ok; };
const enregistrer = (png, nom) => { if (!png) return; fs.writeFileSync(path.join(SHOTS, nom), Buffer.from(png.split(',')[1], 'base64')); };
const design = (r, ou, quoi) => {
  dit(r.cibles.length === 0, `D ${ou} : ${quoi} — cibles ≥ 44 × 44`, r.cibles.slice(0, 6));
  dit(r.contrastes.length === 0, `D ${ou} : ${quoi} — contrastes ≥ 4,5:1`, r.contrastes.slice(0, 6));
  dit(r.longs.length === 0, `D ${ou} : ${quoi} — au plus 8 mots par bloc`, r.longs.slice(0, 6));
  if (r.imageLarge != null) dit(r.imageDeborde <= 0 && r.imageLarge <= 440, `D ${ou} : ${quoi} — l’aperçu de l’image tient dans sa feuille`, { deborde: r.imageDeborde, large: r.imageLarge });
  dit(r.couleurs.length === 0 && r.debord <= 0 && r.pleins <= 1, `D ${ou} : ${quoi} — ni rouge ni orange, aucun débordement, un plein au plus`, { c: r.couleurs.slice(0, 4), d: r.debord, p: r.pleins });
};

(async () => {
  try { construire(); } catch (e) { dit(false, 'la page du banc se construit (« Partager mon mois » existe)', String(e.message).slice(0, 300)); console.log(`\n${verts} verts, ${rouges} rouges`); process.exit(1); }
  const srv = await servir();
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [nomV, V] of [['390', TEL], ['1512', ORDI]]) for (const sombre of [false, true]) {
      const ou = nomV + (sombre ? ' · sombre' : ''); const th = sombre ? '&theme=dark' : ''; const suf = `${nomV}${sombre ? '-sombre' : ''}`;
      console.log('── ' + ou);
      { const { ctx, pg, erreurs } = await ouvrir(nav, V, `?jeu=plein${th}`);
        const r = await pg.evaluate(MESURE);
        dit(r.d && r.d.mode === 'montants' && r.d.vendu === '423000' && r.d.n === '38' && r.d.benef === '112450', `M ${ou} : les nombres de la vue d'Argent — vendu 4 230 €, 38 ventes, bénéfice 1 124,50 €`, r.d);
        dit(r.d && r.d.sites === 'vinted:564,leboncoin:90,ebay:231,vestiaire:115', `S ${ou} : les quatre sites, parts dans l'ordre FIXE`, r.d && r.d.sites);
        dit(r.image && r.image.w === 1080 && r.image.h === 1350, `I ${ou} : l'image du mois est fabriquée (1080 × 1350, dans le navigateur)`, r.image);
        const px = await pg.evaluate(PIXELS);
        dit(px && px.chauds === 0, `I ${ou} : l'image — aucune couleur chaude (ni orange ni rouge)`, px && { chauds: px.chauds, colores: px.colores });
        enregistrer(px && px.png, `image-montants-${suf}.png`);
        chiffresImage(r, ou, 'montants', ['4' + NB + '230,00' + NB + '€', '1' + NB + '124,50' + NB + '€', '2' + NB + '200,00' + NB + '€', '56' + NB + '%']);
        design(r, ou, 'la feuille');
        await pg.screenshot({ path: path.join(SHOTS, `feuille-${suf}.png`) });
        await toucher(pg, '[data-partage-choix="pourcents"]');
        try { await pg.waitForFunction(() => (document.querySelector('.n-partage') || { getAttribute: () => '' }).getAttribute('data-partage-mode') === 'pourcents', null, { timeout: 3000 }); } catch (_) {}
        await pg.waitForTimeout(600);
        const rP = await pg.evaluate(MESURE);
        dit(rP.d && rP.d.mode === 'pourcents' && rP.d.vendu === '' && rP.d.benef === '' && rP.d.n === '38', `P ${ou} : « Pourcentages » — aucun montant dans l'image (vendu, bénéfice) ; ventes et parts restent`, rP.d);
        const pxP = await pg.evaluate(PIXELS);
        dit(pxP && px && pxP.png !== px.png, `P ${ou} : l'image change avec le choix`);
        enregistrer(pxP && pxP.png, `image-pourcents-${suf}.png`);
        chiffresImage(rP, ou, 'pourcentages', ['29' + NB + '%', '56' + NB + '%']);
        await pg.screenshot({ path: path.join(SHOTS, `feuille-pourcents-${suf}.png`) });
        await toucher(pg, '[data-partage-envoyer]');
        const parts = await pg.evaluate(() => window.__partages.slice());
        dit(parts.length === 1 && parts[0].type === 'image/png' && parts[0].nom === 'VRM-mois-2026-12.png' && parts[0].taille > 5000, `W ${ou} : « Partager » ⇒ le partage du téléphone reçoit LE fichier PNG (aucun nom dans le nom)`, parts);
        dit(erreurs.length === 0, `${ou} : aucune erreur de page`, erreurs);
        await ctx.close(); }
      { const { ctx, pg } = await ouvrir(nav, V, `?jeu=plein&partage=non${th}`);
        const att = pg.waitForEvent('download', { timeout: 5000 }).catch(() => null);
        await toucher(pg, '[data-partage-envoyer]');
        const dl = await att;
        dit(dl && dl.suggestedFilename() === 'VRM-mois-2026-12.png', `W ${ou} : sans partage du téléphone ⇒ le PNG se télécharge`, dl && dl.suggestedFilename());
        await ctx.close(); }
      { const { ctx, pg } = await ouvrir(nav, V, `?jeu=pire${th}`);
        const r = await pg.evaluate(MESURE);
        dit(r.d && r.d.benef === '' && r.d.sites === '' && r.d.vendu === '128499990', `X ${ou} : pire cas — bénéfice pas su ⇒ « — » ; un site pas lu ⇒ aucune part ; gros montant entier`, r.d);
        const px = await pg.evaluate(PIXELS); enregistrer(px && px.png, `image-pire-${suf}.png`);
        chiffresImage(r, ou, 'pire cas', ['1' + NB + '284' + NB + '999,90' + NB + '€']);
        dit(px && px.chauds === 0, `X ${ou} : pire cas — l'image reste neutre`);
        design(r, ou, 'pire cas');
        await ctx.close(); }
      { const { ctx, pg } = await ouvrir(nav, V, `?jeu=seul${th}`);
        const px = await pg.evaluate(PIXELS); enregistrer(px && px.png, `image-seul-${suf}.png`);
        const r = await pg.evaluate(MESURE);
        dit(r.d && r.d.sites === 'vinted:1000' && r.image, `X ${ou} : un mois passé, un seul site ⇒ l'image se fait (ventes finalisées du mois)`, r.d);
        await ctx.close(); }
      { const { ctx, pg } = await ouvrir(nav, V, `?jeu=vide${th}`);
        const r = await pg.evaluate(MESURE);
        dit(r.etat === 'passu' && !r.image, `E ${ou} : rien de lu ⇒ dit, aucune image inventée`, { e: r.etat, i: r.image });
        await pg.screenshot({ path: path.join(SHOTS, `vide-${suf}.png`) });
        await ctx.close(); }
    }
  } finally { await nav.close(); srv.close(); try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${verts} verts, ${rouges} rouges — captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
