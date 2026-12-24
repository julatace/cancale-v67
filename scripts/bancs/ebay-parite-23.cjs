#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════
//  Banc ebay-parite-23 (23 déc., lot ebay-parite) — les écrans des chantiers 1, 5 et 13, sur la page outils/ebay-parite/
//  (données INVENTÉES, forme de la vraie route), à 390 tactile (iPhone), 360×780 tactile (Samsung) et 1512, clair et sombre ;
//  captures dans SHOTS (regardées).
//  Règles jugées :
//   1. bordereaux à la suite : le PDF rangé n'est PAS rouvert chez eBay (dit « déjà dans ton PDF ») ; « Ouvrir la suivante »
//      ouvre e2, puis e3, puis e4, chacune une fois, puis « Terminé » ; « Toutes sur eBay » = la liste à expédier ; la phrase
//      visible tient en ≤ 8 mots ; « Pourquoi ? » présent ;
//   13. retour remis en vente : rien ne part avant SA case « Reçu et vérifié » ; la confirmation dit le prix et les frais ;
//      ce qui part : `recuVerifie:true`, `confirme:true`, le prix VU, `fraisMaxC` = les frais lus ; frais pas dits ⇒ aucun
//      geste proposé ;
//   5. absence : « eBay ne laisse plus VRM la régler », le lien Seller Hub, l'aller vers Mode vacances ; AUCUN `absenceregler`
//      envoyé ;
//   partout : cibles ≥ 44 px, aucun débord horizontal, aucune clé brute, aucune erreur de page, jamais « paire ».
//        SHOTS=/tmp/x node scripts/bancs/ebay-parite-23.cjs
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = path.join(RACINE, 'node_modules');
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8987;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-ebay-parite-23');
const DOSSIER = path.join(os.tmpdir(), 'banc-ebay-parite-23-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 400) : '')); } };
function construire() {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx'); fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'ebay-parite', 'page.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error' })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'ebay-parite', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });
// Les mesures communes (cibles, débord, clés brutes, « paire »).
const communs = (p) => p.evaluate(() => ({
  petits: [...document.querySelectorAll('button, a, [role="button"], [role="switch"]')].filter((b) => b.getClientRects().length && b.getBoundingClientRect().height < 43.5 && !b.closest('[aria-hidden="true"]')).map((b) => (b.textContent || b.getAttribute('aria-label') || '').trim().slice(0, 30)).slice(0, 5),
  debord: document.scrollingElement.scrollWidth - innerWidth,
  cles: (document.body.innerText.match(/\b[a-z][a-zA-Z0-9]*\.[a-z][a-zA-Z0-9]*\.[a-zA-Z0-9_.]+\b/g) || []).filter((x) => !/^www\.|ebay\.(fr|de)/.test(x)).slice(0, 3),
  paire: /\bpaires?\b/i.test(document.body.innerText),
}));
(async () => {
  await construire(); const srv = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [l, h, tact, nom] of [[390, 844, true, 'iphone'], [360, 780, true, 'samsung'], [1512, 900, false, 'ordi']]) for (const theme of ['light', 'dark']) {
      const t = `${nom}-${theme}`;
      const ctx = await nav.newContext({ viewport: { width: l, height: h }, hasTouch: tact, isMobile: tact, deviceScaleFactor: tact ? 2 : 1, locale: 'fr-FR' });
      const ouvrir = async (q) => { const p = await ctx.newPage(); p.__err = []; p.on('pageerror', (e) => p.__err.push(String(e))); await p.goto(`http://127.0.0.1:${PORT}/?theme=${theme}&${q}`); await p.waitForSelector('[data-banc-pret]'); return p; };
      const verifCommuns = async (p, ou) => { const c = await communs(p); dit(!c.petits.length, `${t} ${ou} : cibles ≥ 44 px`, c.petits); dit(c.debord <= 0, `${t} ${ou} : aucun débord`, c.debord); dit(!c.cles.length, `${t} ${ou} : aucune clé brute`, c.cles); dit(!c.paire, `${t} ${ou} : jamais « paire »`); dit(!p.__err.length, `${t} ${ou} : aucune erreur de page`, p.__err); };

      // ── 1. Bordereaux à la suite ──
      { const p = await ouvrir('vue=bordereaux'); await p.waitForSelector('[data-ebp-bord]');
        const e = await p.evaluate(() => ({ n: document.querySelector('[data-ebp-bord]').getAttribute('data-ebp-bord'), pdf: document.querySelector('[data-ebp-bord-pdf]') && document.querySelector('[data-ebp-bord]').getAttribute('data-ebp-bord-pdf'),
          lignes: [...document.querySelectorAll('[data-ebp-bord-ligne]')].map((x) => x.getAttribute('data-ebp-bord-ligne')), court: (document.querySelector('[data-ebp-bord-court]') || {}).textContent || '',
          pourquoi: !!document.querySelector('[data-ebp-bord-pourquoi]'), toutes: (document.querySelector('[data-ebp-bord-toutes]') || { getAttribute: () => '' }).getAttribute('data-ebp-bord-toutes'),
          rang: (document.querySelector('[data-ebp-bord-rang]') || { getAttribute: () => '' }).getAttribute('data-ebp-bord-rang') }));
        dit(e.n === '3' && e.pdf === '1' && e.lignes.join(',') === 'e2,e3,e4', `${t} bordereaux : 3 chez eBay (e2,e3,e4), le PDF rangé (e1) dit à part, Vinted absent`, e);
        dit(e.court.trim().split(/\s+/).length <= 8 && e.pourquoi, `${t} bordereaux : une phrase ≤ 8 mots + « Pourquoi ? »`, e.court);
        dit(e.toutes === 'https://www.ebay.fr/sh/ord/?filter=status:AWAITING_SHIPMENT' && e.rang === '1/3', `${t} bordereaux : « Toutes sur eBay » = la liste à expédier ; la suivante 1/3`, e);
        await p.screenshot({ path: path.join(SHOTS, `bordereaux-${t}.png`) });
        await verifCommuns(p, 'bordereaux');
        for (let i = 0; i < 3; i++) await p.click('[data-ebp-bord-suivante]');
        const apres = await p.evaluate(() => ({ ouverts: window.__ouverts, fini: !!document.querySelector('[data-ebp-bord-fini]'), marques: [...document.querySelectorAll('[data-ebp-bord-ouverte="1"]')].length }));
        dit(apres.ouverts.length === 3 && apres.ouverts.every((u, i) => u === `https://www.ebay.fr/sh/ord/details?orderid=12-0000${i + 2}-0000${i + 2}`) && apres.fini && apres.marques === 3, `${t} bordereaux : à la suite e2 → e3 → e4, chacune une fois, puis « Terminé »`, apres);
        await p.screenshot({ path: path.join(SHOTS, `bordereaux-fini-${t}.png`) });
        await p.close(); }

      // ── 13. Retour remis en vente ──
      { const p = await ouvrir('vue=revendre&frais=35'); await p.waitForSelector('[data-ebp-revendre="pret"]');
        await p.screenshot({ path: path.join(SHOTS, `revendre-${t}.png`) });
        await verifCommuns(p, 'revendre');
        await p.click('[data-ebp-revendre-lancer]').catch(() => {});
        await p.waitForTimeout(150);
        const avant = await p.evaluate(() => window.__envois.filter((x) => x.action === 'retourrevendre').length);
        dit(avant === 0, `${t} revendre : sans « Reçu et vérifié », rien ne part`, avant);
        await p.click('[data-ebp-revendre-verifie]');
        await p.click('[data-ebp-revendre-lancer]');
        await p.waitForSelector('[data-ebp-revendre-msg="ok"]');
        const e = await p.evaluate(() => ({ conf: window.__conf, envoi: window.__envois.find((x) => x.action === 'retourrevendre') }));
        dit(e.conf && /80,00/.test(e.conf.desc) && /0,35/.test(e.conf.desc), `${t} revendre : la confirmation dit le prix (80 €) et les frais (0,35 €)`, e.conf);
        dit(e.envoi && e.envoi.recuVerifie === true && e.envoi.confirme === true && e.envoi.prixVu === '80.00' && e.envoi.fraisMaxC === 35 && e.envoi.numero === '42' && !('fraisInconnusOk' in e.envoi), `${t} revendre : ce qui part — reçu-vérifié, confirmé, prix vu, frais vus, le N° 42`, e.envoi);
        await p.screenshot({ path: path.join(SHOTS, `revendre-fait-${t}.png`) });
        await p.close();
        const m = await ouvrir('vue=revendre&frais=muet'); await m.waitForSelector('[data-ebp-revendre="frais-pas-dits"]');
        const mm = await m.evaluate(() => ({ lancer: !!document.querySelector('[data-ebp-revendre-lancer]'), txt: document.querySelector('[data-ebp-revendre-ligne]').textContent }));
        dit(!mm.lancer && /frais pas dits/.test(mm.txt), `${t} revendre : frais pas dits par eBay ⇒ aucun geste, dit`, mm);
        await m.close(); }

      // ── 5. Absence ──
      { const p = await ouvrir('vue=absence'); await p.waitForSelector('[data-eplus-vers-vacances]');
        const e = await p.evaluate(() => ({ lien: (document.querySelector('[data-eplus-lien]') || { getAttribute: () => '' }).getAttribute('data-eplus-lien'), txt: document.body.innerText,
          pourquoi: !!document.querySelector('[data-eplus-absence-pourquoi]'), regler: window.__envois.filter((x) => x.action === 'absenceregler').length }));
        dit(e.lien === 'https://www.ebay.fr/sh/settings/time-away' && /ne laisse plus VRM la régler/.test(e.txt) && e.pourquoi, `${t} absence : dit, lien Seller Hub, « Pourquoi ? »`, e.lien);
        await p.screenshot({ path: path.join(SHOTS, `absence-${t}.png`) });
        await verifCommuns(p, 'absence');
        const aller = []; await p.exposeFunction('__aller', (d) => aller.push(d));
        await p.evaluate(() => window.addEventListener('vrm:aller', (ev) => window.__aller(ev.detail)));
        await p.click('[data-eplus-vers-vacances]'); await p.waitForTimeout(100);
        dit(aller[0] === '?tab=settings&section=vacances' && e.regler === 0, `${t} absence : « Partir en vacances dans VRM » ouvre Mode vacances ; aucun absenceregler`, aller);
        await p.close(); }
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${verts} ✅ · ${rouges} ❌  (captures : ${SHOTS})`);
  process.exit(rouges ? 1 : 0);
})();
