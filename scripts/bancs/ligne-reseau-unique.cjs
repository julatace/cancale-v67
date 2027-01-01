// UNE SEULE LIGNE DU RÉSEAU À LA FOIS (1er janv. 2027) — monte le VRAI composant (src/LigneReseau.jsx) plusieurs fois dans une page et compte
// les lignes peintes, à CHAQUE changement de la page : hors ligne + file, envoyés + enregistré, base lente + enregistré, etc.
// Aucune donnée, aucun réseau. Lancer : node scripts/bancs/ligne-reseau-unique.cjs   (NAVIGATEUR=webkit pour Safari) — SRC=<dossier> : un autre arbre.
'use strict'; require('./_porte-banc.cjs');
const path = require('path'); const R = path.join(__dirname, '..', '..'), SRC = process.env.SRC || path.join(R, 'src');
const esbuild = require(path.join(R, 'node_modules', 'esbuild')); const { lancer } = require('./_navigateur.cjs');
let PW; try { PW = require('playwright'); } catch (_) { PW = require(path.join(R, 'node_modules', 'playwright')); }
let ko = 0; const dit = (b, q, d) => { if (!b) ko++; console.log(`${b ? '✅' : '❌'} ${q}${d ? ' — ' + d : ''}`); };
const P = ['hors', 'envoi', 'attente', 'enattente', 'envoyes', 'enregistre', 'trancher', 'peine'];
(async () => {
  const o = await esbuild.build({ stdin: { resolveDir: R, loader: 'jsx', contents: `import React from 'react'; import { createRoot } from 'react-dom/client'; import { flushSync } from 'react-dom'; import { LigneReseau } from ${JSON.stringify(path.join(SRC, 'LigneReseau.jsx'))};
    const r = createRoot(document.getElementById('r')); let max = 0; const n = () => document.querySelectorAll('.vrm-lr').length;
    new MutationObserver(() => { max = Math.max(max, n()); }).observe(document.body, { childList: true, subtree: true });
    window.montrer = (l) => { max = 0; flushSync(() => r.render(<div className="vrm-main">{l.map((e) => <LigneReseau key={e} etat={e} texte={e}/>)}</div>)); return new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(() => f({ n: n(), max, e: (document.querySelector('.vrm-lr') || { dataset: {} }).dataset.etatReseau || '', place: document.documentElement.hasAttribute('data-ligne-reseau') })))); };` },
    bundle: true, write: false, outdir: 'x', format: 'iife', jsx: 'automatic', loader: { '.js': 'jsx' }, define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' }, logLevel: 'silent' });
  const nav = await lancer(PW, { executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--no-sandbox'] }), pg = await nav.newPage({ viewport: { width: 390, height: 844 } });
  await pg.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><div id="r"></div>' })); await pg.goto('http://localhost/'); for (const f of o.outputFiles) await (f.path.endsWith('.css') ? pg.addStyleTag({ content: f.text }) : pg.addScriptTag({ content: f.text }));
  const mal = []; let vus = 0;
  for (let m = 0; m < 1 << P.length; m++) for (const inv of [false, true]) {
    const la = P.filter((_, i) => m & (1 << i)), v = await pg.evaluate((l) => window.montrer(l), inv ? la.slice().reverse() : la); vus++;
    if (v.n !== (la.length ? 1 : 0) || v.max > 1 || v.e !== (la[0] || '') || v.place !== !!la.length) mal.push(la.join('+') + ' ' + JSON.stringify(v));
  }
  dit(!mal.length, `L1 ${vus} ensembles de demandes : une seule ligne peinte, la plus importante, sa place tenue`, mal.length ? mal.length + ' en défaut : ' + mal.slice(0, 3).join(' ; ') : '');
  await nav.close(); console.log(ko ? `❌ ${ko} rouge(s)` : '✅ une seule ligne à la fois'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌ le banc a levé —', e.message); process.exit(1); });
