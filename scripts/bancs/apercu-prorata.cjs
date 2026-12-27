// ════════════════════════════════════════════════════════════════════════════
//  BANC — « TU PAIES X AUJOURD'HUI, PUIS Y LE … » DANS LA CONFIRMATION (26 déc. 2026, ro-prorata)
// ════════════════════════════════════════════════════════════════════════════
//  Le VRAI dialogue (src/natif/V4Dialogue.jsx) avec le VRAI aperçu (src/abonnement/ApercuProrata.jsx), monté comme ConfirmHost
//  (src/App.jsx), aperçus inventés. 390 et 1512 px, clair et sombre, français et allemand (le plus long). esbuild, hors build de l'app.
//    P1 la phrase dit les deux montants et la date ; P2 le détail s'additionne ; P3 rien ne déborde, rien n'est coupé ;
//    P4 le bouton et « Annuler » sont dans l'écran, ≥ 44 px ; P5 texte lisible (contraste ≥ 4,5).
//    node scripts/bancs/apercu-prorata.cjs   (captures : SHOTS=<dossier>)
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..'), NM = path.join(RACINE, 'node_modules');
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-apercu-prorata'); fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0; const dit = (c, t, d) => { c ? ok++ : ko++; console.log(`  ${c ? '✅' : '❌'} ${t}${!c && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 500) : ''}`); };
const L1 = '2027-01-14T10:00:00Z', L2 = '2027-12-26T10:00:00Z', B0 = { valideS: 600, dateProrata: 1, soldeReste: 0, solde: 0, reporte: 0, prixGaranti: false };
const CAS = {
  montee: { a: { ...B0, sens: 'monte', plan: 'pro', planActuel: 'extension', aujourdhui: 643, montantVu: 643, nouveau: 1290, credit: 647, prochain: { centimes: 1999, le: L1, remise: 0 } }, plan: 'pro' },
  complet: { a: { ...B0, sens: 'monte', plan: 'illimite', planActuel: 'pro', aujourdhui: 122, montantVu: 122, nouveau: 1129, credit: 907, solde: 100, soldeReste: 200, prixGaranti: true, prochain: { centimes: 1749, le: L1, remise: 30 } }, plan: 'illimite', note: 'montant-change' },
  annuel: { a: { ...B0, sens: 'monte', plan: 'pro', planActuel: 'pro', aujourdhui: 18712, montantVu: 18712, nouveau: 19999, credit: 1287, prochain: { centimes: 19999, le: L2, remise: 0 } }, plan: 'pro' },
  descente: { a: { ...B0, sens: 'descend', plan: 'extension', planActuel: 'pro', aujourdhui: 0, gardeJusquau: L1, prochain: { centimes: 999, le: L1, remise: 0 } }, plan: 'extension' },
};
const entree = (lg) => `import React from 'react'; import { createRoot } from 'react-dom/client';
import { ajouterSourceApp, tr } from './src/i18n/index.js';
import T1 from './src/i18n/langues/${lg}.js';
import './src/natif/index.js'; import { V4Dialogue } from './src/natif/V4Dialogue.jsx'; import { ApercuProrata, eurosApercu } from './src/abonnement/ApercuProrata.jsx';
ajouterSourceApp(T1);
const c = ${JSON.stringify(CAS)}[new URLSearchParams(location.search).get('cas')], nom = tr('offres.nom.' + c.plan), d = c.a.sens === 'descend', date = '14/01/2027';
createRoot(document.getElementById('r')).render(<V4Dialogue ouverte onFermer={() => {}} className="vrm-confirmation" titre={tr(d ? 'lc.abo.descend.titre' : 'lc.abo.monte.titre', { nom })} texte={tr(d ? 'lc.abo.descend.desc' : 'lc.abo.monte.desc', { nom, date })}
  principal={{ libelle: d ? tr('offres.passer', { nom }) : tr('prorata.payer', { n: eurosApercu(c.a.aujourdhui) }), onClick: () => {}, attrs: { 'data-confirmer-ok': '' } }} secondaire={{ libelle: tr('plans20.annuler'), onClick: () => {} }}><ApercuProrata a={c.a} x={{ mentionTva: 'franchise' }} note={c.note || ''}/></V4Dialogue>);`;
(async () => {
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'ap-')); let nav, srv;
  try {
    for (const lg of ['fr', 'de']) await esbuild.build({ stdin: { contents: entree(lg), resolveDir: RACINE, loader: 'jsx' }, bundle: true, outfile: path.join(D, lg + '.js'), loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, nodePaths: [NM], logLevel: 'error' });
    srv = http.createServer((q, r) => { const u = new URL(q.url, 'http://x'); const f = path.join(D, u.pathname.slice(1)); if (u.pathname !== '/' && fs.existsSync(f)) { r.writeHead(200, { 'content-type': /css$/.test(f) ? 'text/css' : /js$/.test(f) ? 'text/javascript' : 'font/woff2' }); return r.end(fs.readFileSync(f)); }
      if (u.pathname !== '/') { r.writeHead(404); return r.end(); }
      const lg = u.searchParams.get('lg'), th = u.searchParams.get('theme'); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(`<!doctype html><html lang="${lg}" data-theme="${th}"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="${lg}.css"><style>html,body{margin:0;background:var(--n-fond)}</style><div id="r"></div><script src="${lg}.js"></script></html>`); });
    await new Promise((f) => srv.listen(0, f)); const port = srv.address().port;
    nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const [cas, c] of Object.entries(CAS)) for (const [w, th, lg] of [[390, 'dark', 'fr'], [1512, 'dark', 'fr'], [390, 'light', 'fr'], [390, 'dark', 'de']]) {
      const pg = await nav.newPage({ viewport: { width: w, height: w === 390 ? 760 : 900 } }), err = []; pg.on('pageerror', (e) => err.push(e.message));
      await pg.goto(`http://localhost:${port}/?cas=${cas}&theme=${th}&lg=${lg}`); await pg.waitForSelector('[data-apercu-prorata]', { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(700);
      const n = `${cas} ${w} ${th} ${lg}`; await pg.screenshot({ path: path.join(SHOTS, n.replace(/ /g, '-') + '.png') });
      const m = await pg.evaluate(() => {
        const L = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
        const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number), a = document.querySelector('[data-apercu-prorata]'); if (!a) return null;
        const fond = (e) => { for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length >= 3 && (c[3] == null || c[3] > 0.9)) return c; } return [255, 255, 255]; };
        const contrastes = [...a.querySelectorAll('p,dt,dd,small')].map((e) => { const x = L(rgb(getComputedStyle(e).color).slice(0, 3)), y = L(fond(e).slice(0, 3)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); });
        return { phrase: a.querySelector('[data-apercu-phrase]').innerText, lignes: [...a.querySelectorAll('[data-centimes]')].map((e) => [e.getAttribute('data-apercu-ligne'), Number(e.getAttribute('data-centimes'))]), coupe: [...a.querySelectorAll('*')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').length, deborde: document.documentElement.scrollWidth - innerWidth,
          boutons: [...document.querySelectorAll('[data-confirmer-ok],[data-v4d-secondaire]')].map((b) => { const r = b.getBoundingClientRect(); return { h: r.height, bas: r.bottom <= innerHeight, haut: r.top >= 0 }; }), contraste: Math.min(...contrastes) };
      });
      const v = (x) => (x / 100).toFixed(2).replace('.', ',');
      dit(m && !err.length && m.phrase.includes(v(c.a.prochain.centimes)) && (c.a.aujourdhui === 0 || m.phrase.includes(v(c.a.aujourdhui))) && /2027/.test(m.phrase) && !/\{|prorata\./.test(m.phrase), `P1 ${n} · ${m && m.phrase}`, { m, err });
      const T = m && m.lignes.find((l) => l[0] === 'total'); dit(m && (!m.lignes.length || m.lignes.filter((l) => l[0] !== 'total').reduce((s, l) => s + l[1], 0) === T[1]), `P2 ${n} · le détail s’additionne`, m && m.lignes);
      dit(m && m.coupe === 0 && m.deborde <= 0 && m.boutons.length === 2 && m.boutons.every((b) => b.h >= 44 && b.bas && b.haut) && m.contraste >= 4.5, `P3-P5 ${n} · rien de coupé, boutons dans l’écran, lisible`, m);
      await pg.close();
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.message || e)); }
  if (nav) await nav.close(); if (srv) srv.close(); fs.rmSync(D, { recursive: true, force: true });
  console.log(`${ko ? '❌' : '✅'} banc apercu-prorata : ${ok} verts, ${ko} rouge(s) · captures ${SHOTS}`); process.exit(ko ? 1 : 0);
})();
