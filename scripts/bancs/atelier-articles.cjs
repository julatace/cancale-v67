// ═══════════════════════════════════════════════════════════
//  BANC — « MES ARTICLES » (14 déc. 2026, lot filigrane-dossiers)
//  Julien : « un dossier où on peut voir les articles qu'on a publiés, parce qu'il y a juste photo ».
//  Le VRAI atelier (src/atelier/Atelier.jsx) et le VRAI écran (src/atelier/Articles.jsx, règle src/atelier/articles.js), une base
//  INVENTÉE (outils/atelier-vente/banc.jsx) : 4 dossiers dont DEUX au même titre ; le N° 231 publié sur Vinted (annonce au N°,
//  présent) et Leboncoin (lien relié, lu) ; le N° 228 vendu (vente au N°, plus présent) ; le N° 232 au même titre que le 231, rien
//  publié ; le N° 233 posté sur Vestiaire, pas encore vu. Mesures (data-* seulement) :
//   R1 « Publiés » par défaut : 231 (en ligne, Vinted + Leboncoin) et 228 (vendu) — jamais le 232 (même titre, pas son N°) ;
//   R2 « À publier » : 232 et 233 ; « Tous » : les 4 ;
//   R3 toucher une rangée ⇒ SA publication (l'écran « Publication » de l'atelier) ;
//   +  cibles ≥ 44, aucun débordement, aucune erreur de page ; captures 390 sombre et 1512 clair.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = path.join(RACINE, 'node_modules');
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8973;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-atelier-articles');
const DOSSIER = path.join(os.tmpdir(), 'banc-atelier-articles-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

function construire() {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'atelier-vente', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [{ name: 'banc', setup(b) {
      b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
      b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
      b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'compte-bloque-banc.js') }));
      b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'bouton-extension-banc.jsx') }));
    } }] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'atelier-vente', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.startsWith('/rest/')) { res.writeHead(503); res.end(); return; }
  let f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (u.startsWith('/brands/')) f = path.join(RACINE, 'public', u.replace(/^\/+/, ''));
  if ((!f.startsWith(DOSSIER) && !u.startsWith('/brands/')) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

const SEMER = () => {
  const s = window.__store;
  const t = 'Nike Air Max 90 blanche 42';
  s.vrm_fiches_neuves = {
    e228: { id: 'e228', numero: '228', origine: 'en-attente', titre: 'Asics Gel 1130', prix: 75, creeAt: '2026-11-30T10:00:00Z', marquees: true },
    f231: { id: 'f231', numero: '231', origine: 'en-attente', titre: t, prix: 89, creeAt: '2026-12-14T10:10:00Z', marquees: true, lienLbc: { adId: 'L5', at: '2026-12-14T11:00:00Z' } },
    f232: { id: 'f232', numero: '232', origine: 'en-attente', titre: t, prix: 89, creeAt: '2026-12-14T10:20:00Z', marquees: true },
    f233: { id: 'f233', numero: '233', origine: 'en-attente', titre: 'Carhartt veste Detroit', prix: 120, creeAt: '2026-12-13T09:00:00Z', lienVc: { productId: 'V9', at: '2026-12-13T10:00:00Z' } },
  };
  // (14 déc., « Reconnu par VRM ») le 231 a d'abord été publié sur Lucie (7000), supprimé, puis republié sur Marc (7001) : reconnu par la marque.
  s.vinted_annonce_numeros = { 7000: { numero: '231', accountId: '111', numberedAt: '2026-12-13T10:00:00Z' }, 7001: { numero: '231', accountId: '222', numberedAt: '2026-12-14T10:00:00Z', enAttente: { fiche: 'f231', par: 'marque' } }, 7002: { titre: t } };
  s.vinted_account_labels = { 111: 'Lucie', 222: 'Marc' };
  s.vrm_reconnu_historique = [{ id: 'annonce:7001:231', sorte: 'republiee', numero: '231', item: '7001', de: '111', vers: '222', deNom: 'Lucie', versNom: 'Marc', fiche: 'f231', photo: null, titre: t, at: '2026-12-14T10:00:00Z' }];
  s.vinted_sale_overrides = { tx9: { numero: '228' } };
  s.vinted_nums_physiques = { nums: ['231', '17'], at: '2026-12-14T09:00:00Z' };
  window.__sitesEA = { leboncoin: { ids: new Set(['L5']), titres: {} }, vestiaire: { ids: new Set(), titres: {} }, ebay: new Set(), ebayIds: new Set(), empreintes: {}, marques: {} };
  const vig = (h) => { const c = document.createElement('canvas'); c.width = 96; c.height = 96; const g = c.getContext('2d'); const d = g.createLinearGradient(0, 0, 96, 96); d.addColorStop(0, `hsl(${h},30%,78%)`); d.addColorStop(1, `hsl(${h},25%,52%)`); g.fillStyle = d; g.fillRect(0, 0, 96, 96);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(48, 56, 30, 14, -0.2, 0, 6.3); g.fill(); return c.toDataURL('image/jpeg', 0.85); };
  window.__vignettes = { 228: vig(20), 231: vig(210), 232: vig(150), 233: vig(90) };
};
const CIBLES = () => { const out = []; for (const el of document.querySelectorAll('[data-atv-ecran="articles"] button')) { const b = el.getBoundingClientRect(); if (b.width <= 1) continue; if (b.width < 43.5 || b.height < 43.5) out.push({ q: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) }); } return out; };

async function passe(nav, { largeur, hauteur, tactile, theme }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme });
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const nom = `A${largeur}-${theme}`;
  await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
  await page.waitForSelector('[data-banc-ouvrir]');
  await page.evaluate(SEMER);
  await page.evaluate(() => window.__ouvrir({ articles: true }));
  try { await page.waitForSelector('[data-atv-ecran="articles"] [data-ata-liste]', { timeout: 15000 }); } catch (e) { console.log(await page.evaluate(() => (document.querySelector('[data-atv-ecran]') || {}).outerHTML?.slice(0, 600)), erreurs); throw e; }
  await page.waitForFunction(() => !document.querySelector('[data-ata-site-etat="lecture"]'), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
  const lire = () => page.evaluate(() => ({ filtre: (document.querySelector('[data-ata-filtre]') || {}).getAttribute && document.querySelector('[data-ata-filtre]').getAttribute('data-ata-filtre'),
    rangs: [...document.querySelectorAll('[data-ata-article]')].map((e) => ({ n: e.getAttribute('data-ata-article'), etat: e.getAttribute('data-ata-etat'), sites: e.getAttribute('data-ata-sites'),
      par: Object.fromEntries([...e.querySelectorAll('[data-ata-site]')].map((x) => [x.getAttribute('data-ata-site'), x.getAttribute('data-ata-site-etat')])) })) }));
  const r1 = await lire();
  const p231 = r1.rangs.find((x) => x.n === '231'), p228 = r1.rangs.find((x) => x.n === '228');
  dit(r1.filtre === 'publies' && r1.rangs.map((x) => x.n).join() === '231,228' && p231 && p231.etat === 'en-ligne' && p231.sites === 'vinted,leboncoin' && p228 && p228.etat === 'vendu',
    `${nom} R1 « Publiés » : 231 en ligne (Vinted + Leboncoin), 228 vendu ; jamais le 232 au même titre`, r1);
  const rc = await page.evaluate(() => ({ histo: (document.querySelector('[data-rc-histo]') || { getAttribute: () => null }).getAttribute('data-rc-histo'),
    ligne: ((document.querySelector('[data-rc-ligne]') || {}).textContent || '').replace(/\s+/g, ' ').trim(),
    parcours: (document.querySelector('[data-ata-article="231"] [data-rc-parcours]') || { getAttribute: () => null }).getAttribute('data-rc-parcours'),
    txt: ((document.querySelector('[data-ata-article="231"] [data-rc-parcours]') || {}).textContent || '') }));
  dit(rc.histo === '1' && /Republiée sur Marc/.test(rc.ligne) && /N° 231 gardé/.test(rc.ligne) && rc.parcours === 'en-ligne,remplacee' && /Marc · en ligne/.test(rc.txt) && /Lucie · remplacée/.test(rc.txt),
    `${nom} R4 « Reconnu par VRM » : l’historique, et le 231 « Marc · en ligne », « Lucie · remplacée »`, rc);
  // R5 (lu sur la capture du 14 déc. : une clé brute « natif.pourquoi », un titre encre sur encre) : tout texte du bloc est
  // traduit (aucune clé « a.b »), et lisible (la couleur du texte n'est pas celle du fond de la carte).
  const r5 = await page.evaluate(() => {
    const s = document.querySelector('[data-rc-histo]'); if (!s) return { manque: true };
    const cles = [...s.querySelectorAll('button, h3, b, span')].map((e) => (e.childElementCount ? '' : e.textContent.trim())).filter((t) => /^[a-z]+\.[a-zA-Z.]+$/.test(t));
    const fondDe = (e) => { for (let x = e; x; x = x.parentElement) { const b = getComputedStyle(x).backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b; } return 'rgb(255, 255, 255)'; };
    const illisibles = [...s.querySelectorAll('[data-rc-ligne] b, [data-rc-pourquoi]')].filter((e) => getComputedStyle(e).color === fondDe(e) || (() => {
      const n = (c) => (c.match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number); const a = n(getComputedStyle(e).color), b = n(fondDe(e));
      const L = (v) => v.map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((t, c, i) => t + c * [0.2126, 0.7152, 0.0722][i], 0);
      const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) < 4.5; })()).map((e) => e.textContent.trim());
    return { cles, illisibles };
  });
  dit(r5 && !r5.manque && !r5.cles.length && !r5.illisibles.length, `${nom} R5 « Reconnu par VRM » : aucun texte en clé brute, tout lisible (contraste ≥ 4,5)`, r5);
  await page.screenshot({ path: path.join(SHOTS, `${nom}-1-publies.png`) });
  const c = await page.evaluate(CIBLES); dit(!c.length, `${nom} cibles ≥ 44`, c);
  const d = await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth); dit(d <= 0, `${nom} aucun débordement`, d);
  await page.click('[data-ata-f="a-publier"]');
  const r2 = await lire();
  await page.click('[data-ata-f="tous"]');
  const r3 = await lire();
  const p233 = r3.rangs.find((x) => x.n === '233');
  dit(r2.rangs.map((x) => x.n).join() === '232,233' && r3.rangs.length === 4 && p233 && p233.par.vestiaire === 'poste' && r3.rangs.find((x) => x.n === '232').etat === 'a-publier',
    `${nom} R2 « À publier » : 232 et 233 (Vestiaire posté, pas vu) ; « Tous » : les 4`, { r2, r3 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SHOTS, `${nom}-2-tous.png`) });
  await page.click('[data-ata-article="231"]');
  let pub = true; try { await page.waitForSelector('[data-atv-ecran="publication"], [data-atvp-ecran], [data-atv-ecran="fin"]', { timeout: 10000 }); } catch (_) { pub = false; }
  dit(pub, `${nom} R3 toucher le 231 ⇒ SA publication`, await page.evaluate(() => { const e = document.querySelector('[data-atv-ecran]'); return e && e.getAttribute('data-atv-ecran'); }));
  dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  await ctx.close();
}

(async () => {
  await construire();
  const serveur = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const p of [{ largeur: 390, hauteur: 844, tactile: true, theme: 'dark' }, { largeur: 1512, hauteur: 945, tactile: false, theme: 'light' }]) {
      console.log(`— ${p.largeur} ${p.theme}`); try { await passe(nav, p); } catch (e) { dit(false, `passe ${p.largeur} : ${String(e.message || e).slice(0, 240)}`); }
    }
  } finally { serveur.close(); await nav.close(); fs.rmSync(DOSSIER, { recursive: true, force: true }); }
  console.log(`${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
