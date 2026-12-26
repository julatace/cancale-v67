require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC — LES MODÈLES DE BORDEREAU PAR TRANSPORTEUR (24 déc. 2026) : src/colis/modelesBordereaux.jsx + la carte de
//  src/colis/ArriveeBordereau.jsx (`Etiquette`), empaquetées seules (esbuild), sur le fond de l'app en clair et en sombre.
//  Données INVENTÉES (titre, N°) ; aucun bordereau réel. Jugé : M chaque transporteur connu rend SON modèle
//  (data-ab-modele), InPost ⇒ mondialrelay, inconnu ⇒ generique ; P aucun texte de donnée dans le dessin (seuls la marque,
//  le produit et les intitulés traduits) ; Z aucune erreur. Captures : une carte par transporteur, 390 et 1512, clair/sombre.
//  `VUES`, `THEMES`, `TRANSP` (liste), `SHOTS`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const R = path.join(__dirname, '..', '..');
const esbuild = require('./_esbuild-app.cjs')(path.join(R, 'node_modules', 'esbuild'));
const { chromium } = require(path.join(R, 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-bordereau-modeles');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
const TOUS = ['mondialrelay', 'inpost', 'chronopost', 'shop2shop', 'vinted', 'ups', 'colissimo', 'relaiscolis', 'laposte', 'dpd', 'gls', 'dhl', 'colisprive', 'fedex', 'amazon', 'brt', 'seur', ''];
const TRANSP = process.env.TRANSP ? liste('TRANSP', '') : TOUS;
const NOMS = { mondialrelay: 'Mondial Relay', inpost: 'Mondial Relay', chronopost: 'Chronopost', shop2shop: 'Chronopost Shop2Shop', vinted: 'Vinted Go', ups: 'UPS', colissimo: 'Colissimo', relaiscolis: 'Relais Colis', laposte: 'La Poste', dpd: 'DPD', gls: 'GLS', dhl: 'DHL', colisprive: 'Colis Privé', fedex: 'FedEx', amazon: 'Amazon', brt: 'BRT', seur: 'SEUR' };
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : '')); } return c; };

const ENTREE = `
import React from 'react'; import { createRoot } from 'react-dom/client';
import { Etiquette } from ${JSON.stringify(path.join(R, 'src/colis/ArriveeBordereau.jsx'))};
import { ajouterSourceApp } from ${JSON.stringify(path.join(R, 'src/i18n/index.js'))};
import FR from ${JSON.stringify(path.join(R, 'src/i18n/langues/fr.js'))};
ajouterSourceApp(FR);
const T = ${JSON.stringify(TRANSP)}, N = ${JSON.stringify(NOMS)};
const photo = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#D9D4CC"/><path d="M6 27c6-1 10-6 15-7 4 0 6 3 13 3v5H6z" fill="#2B2B2E"/><path d="M8 27h26" stroke="#fff" stroke-width="1.4"/></svg>');
function Planche() { return <div className="planche">{T.map((c, i) => <div key={c || 'x'} className="case" data-case={c || 'inconnu'}>
  <Etiquette x={{ id: 'v:' + i, titre: 'Nike Air Max 90 Infrared taille 43', num: String(214 + i), transporteur: N[c] || '', transporteurCle: c, photo, limite: 'avant le 27 déc.' }} plus={0}/></div>)}</div>; }
createRoot(document.getElementById('r')).render(<Planche/>);
`;
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-bm-'));
  fs.writeFileSync(path.join(dir, 'entree.jsx'), ENTREE);
  await esbuild.build({ entryPoints: [path.join(dir, 'entree.jsx')], bundle: true, outdir: dir, format: 'esm', jsx: 'automatic', loader: { '.js': 'jsx', '.png': 'dataurl', '.svg': 'dataurl', '.woff2': 'dataurl' }, define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' }, logLevel: 'error', nodePaths: [path.join(R, 'node_modules')] });
  const css = fs.existsSync(path.join(dir, 'entree.css')) ? fs.readFileSync(path.join(dir, 'entree.css'), 'utf8') : '';
  const page = (sombre) => `<!doctype html><html><head><meta charset="utf-8"><style>${css}
    body { margin: 0; padding: 20px; font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif; background: ${sombre ? '#0B0B0D' : '#DFE1E5'}; }
    .planche { display: flex; flex-wrap: wrap; gap: 26px; justify-content: center; }
    .case { display: flex; justify-content: center; }
    .case .vrm-ab-lab { opacity: 1 !important; }
  </style></head><body><div id="r"></div><script type="module" src="/entree.js"></script></body></html>`;
  const srv = http.createServer((q, s) => {
    if (q.url.startsWith('/entree.js')) { s.writeHead(200, { 'content-type': 'text/javascript' }); return s.end(fs.readFileSync(path.join(dir, 'entree.js'))); }
    s.writeHead(200, { 'content-type': 'text/html' }); s.end(page(/sombre/.test(q.url)));
  });
  await new Promise((r) => srv.listen(0, r));
  const port = srv.address().port;
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const W of LARG) for (const theme of THEMES) {
      console.log(`── ${W} px · ${theme}`);
      const ctx = await nav.newContext({ viewport: { width: W, height: 900 }, deviceScaleFactor: 2, colorScheme: theme === 'sombre' ? 'dark' : 'light' });
      const pg = await ctx.newPage(); const erreurs = [];
      pg.on('pageerror', (e) => erreurs.push(String(e && e.message))); pg.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
      await pg.goto(`http://127.0.0.1:${port}/?${theme}`);
      await pg.waitForSelector('.case .vrm-ab-modele', { timeout: 20000 }).catch(() => {});
      const r = await pg.evaluate(() => [...document.querySelectorAll('.case')].map((c) => {
        const m = c.querySelector('[data-ab-modele]');
        return { c: c.getAttribute('data-case'), m: m && m.getAttribute('data-ab-modele'), textes: m ? [...m.querySelectorAll('text')].map((t) => t.textContent) : [], w: m ? m.getBoundingClientRect().width : 0 };
      }));
      for (const x of r) {
        const attendu = x.c === 'inconnu' ? 'generique' : x.c === 'inpost' ? 'mondialrelay' : x.c;
        dit(x.m === attendu && x.w > 100, `M ${x.c} ⇒ modèle ${attendu}`, x);
        dit(!x.textes.some((t) => /\d{3,}|Nike|Max|déc\./.test(t)), `P ${x.c} : aucun texte de donnée dans le dessin`, x.textes);
      }
      dit(erreurs.length === 0, 'Z aucune erreur', erreurs);
      const cases = await pg.$$('.case');
      if (W === LARG[0]) for (const c of cases) { const k = await c.getAttribute('data-case'); await c.screenshot({ path: path.join(SHOTS, `modele-${k}-${W}-${theme}.png`) }); }
      await pg.screenshot({ path: path.join(SHOTS, `planche-${W}-${theme}.png`), fullPage: true });
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} bordereau-modeles : ${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
