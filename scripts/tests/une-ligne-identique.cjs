// ════════════════════════════════════════════════════════════════════════════
//  UNE LIGNE : MÊME COUPE, MOINS DE MISES EN PAGE (28 nov., vitesse-2) — src/UneLigne.jsx
//
//  La version d'avant (scripts/tests/_une-ligne-avant.jsx, figée ; ou `AVANT=<fichier>`) et celle-ci, montées côte à côte dans la même page,
//  avec les MÊMES textes (courts, longs, espaces insécables, plusieurs lignes au téléphone) et les mêmes largeurs :
//    1. au montage, chaque ligne a le même texte affiché et les mêmes attributs (`data-lignes`, `data-une-ligne-coupee`) ;
//    2. après un changement de largeur (le conteneur rétrécit puis s'élargit) : pareil ;
//    3. démonté puis remonté ; un écran gardé (suspendu, DOM gardé) qui revient, à la même largeur ou à une autre : pareil ;
//    4. un texte changé : pareil ;
//    5. au retour d'un écran gardé au même texte, la nouvelle version ne force qu'UNE mise en page pour toutes les lignes
//       (lectures groupées) — compté par les lectures de `clientWidth` faites entre deux écritures du DOM.
//  `MUTATION=1` : la nouvelle version qui ne compare plus la largeur au retour ⇒ 3c rouge.
//    node scripts/tests/une-ligne-identique.cjs
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { build } = require('esbuild'), { chromium } = require('playwright');
const MUT = process.env.MUTATION === '1';
(async () => {
  const root = path.resolve(__dirname, '../..');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'une-ligne-'));
  process.on('exit', () => { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} });
  // La version d'avant ce lot, figée à côté du test (la CI n'a pas `origin/main`) : scripts/tests/_une-ligne-avant.jsx.
  const avant = fs.readFileSync(process.env.AVANT || path.join(__dirname, '_une-ligne-avant.jsx'), 'utf8');
  fs.writeFileSync(path.join(d, 'Avant.jsx'), avant);
  let neuf = fs.readFileSync(path.join(root, 'src/UneLigne.jsx'), 'utf8');
  if (MUT) { const m = neuf.replace('if (prec && Math.abs(w - prec.w) < 1) { j.w = w; continue; }', '{ j.w = w; continue; }'); if (m === neuf) throw new Error('mutation introuvable'); neuf = m; }
  // (29 nov., vitesse-3) Ses imports relatifs (`./drapeauxRacine.js`) pointent vers src/ : la copie vit dans un dossier temporaire.
  neuf = neuf.replace(/from '\.\/([^']+)'/g, (m, f) => `from '${path.join(root, 'src', f).split(path.sep).join('/')}'`);
  fs.writeFileSync(path.join(d, 'Neuf.jsx'), neuf);
  const js = await build({ stdin: { resolveDir: d, loader: 'jsx', contents: `
    import React from 'react'; import { createRoot } from 'react-dom/client'; import { flushSync } from 'react-dom';
    import { UneLigne as A } from './Avant.jsx'; import { UneLigne as N } from './Neuf.jsx';
    const TEXTES = ['Court', 'Tabavap 5 · Phénix en route vers le point relais de la rue du Faubourg', 'Nike Air Max 90 blanche taille 42 — N° 124 · 14\\u00a0€ · à envoyer avant 18 h',
      'Un mot', 'transporteur partenaire Mondial Relay InPost Chronopost Colissimo', 'Asics Gel-Lyte III « OG » 30\\u00a0% · Vestiaire · 2 j', 'x'.repeat(80), 'Adidas Samba OG noire 41 1/3, lot de deux paires à vérifier'];
    // Un écran GARDÉ (src/ecransGardes.jsx) : suspendu (une promesse jamais résolue), ses effets de mise en page
    // détruits, son DOM GARDÉ ; à son retour, les mêmes éléments, les effets relancés.
    const jamais = new Promise(() => {});
    // Un voisin qui ÉCRIT dans son effet de mise en page (comme les autres effets d'un vrai écran) : entre deux lignes.
    function Ecrit() { const r = React.useRef(null); React.useLayoutEffect(() => { if (r.current) r.current.setAttribute('data-e', String(Math.random()).slice(2, 6)); }); return <i ref={r}/>; }
    function Gel({ gele, children }) { if (gele) throw jamais; return children; }
    function Liste({ C, vu, gele, textes, tel }) { return vu ? <React.Suspense fallback={null}><Gel gele={gele}><div>{textes.map((t, i) => <div key={i} className="cellule"><C texte={t} lignesTel={tel && i % 3 === 0 ? 2 : 1} data-i={i}/><Ecrit/></div>)}</div></Gel></React.Suspense> : null; }
    function App() {
      const [l, setL] = React.useState(180); const [vu, setVu] = React.useState(true); const [gele, setGele] = React.useState(false); const [textes, setTextes] = React.useState(TEXTES);
      window.poser = (x) => flushSync(() => { if ('l' in x) setL(x.l); if ('vu' in x) setVu(x.vu); if ('gele' in x) setGele(x.gele); if ('textes' in x) setTextes(x.textes); });
      return <div style={{ display: 'flex', gap: 20 }}>
        <div id="avant" style={{ width: l }}><Liste C={A} vu={vu} gele={gele} textes={textes} tel={true}/></div>
        <div id="neuf" style={{ width: l }}><Liste C={N} vu={vu} gele={gele} textes={textes} tel={true}/></div>
      </div>;
    }
    createRoot(document.getElementById('root')).render(<App/>);
  ` }, bundle: true, write: false, format: 'iife', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, nodePaths: [path.join(root, 'node_modules')], logLevel: 'silent' });
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
  let n = 0, ko = 0; const ok = (v, m) => { if (v) { n++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m); } };
  try {
    const p = await nav.newPage({ viewport: { width: 390, height: 900 } });
    await p.setContent('<style>body{font:15px/20px Arial,sans-serif;margin:0}.vrm-une-ligne{display:block;overflow:hidden;white-space:nowrap}.vrm-une-ligne[data-lignes="2"]{white-space:normal;max-height:40px}</style><div id="root"></div>');
    await p.addScriptTag({ content: js.outputFiles[0].text });
    const releve = () => p.evaluate(() => ['avant', 'neuf'].map((id) => [...document.querySelectorAll('#' + id + ' .vrm-une-ligne')].map((e) => [e.textContent, e.getAttribute('data-lignes'), e.hasAttribute('data-une-ligne-coupee')].join('|'))));
    const comparer = async (nom) => { await p.waitForTimeout(250); const [a, b] = await releve(); const ecarts = a.filter((x, i) => x !== b[i]); ok(a.length && a.length === b.length && !ecarts.length, `${nom} : ${a.length} lignes, ${ecarts.length} écart(s)${ecarts.length ? ' — ' + JSON.stringify(ecarts.slice(0, 2)) + ' ≠ ' + JSON.stringify(b.filter((x, i) => x !== a[i]).slice(0, 2)) : ''} (coupées : ${a.filter((x) => x.endsWith('|true')).length})`); };
    await comparer('1. au montage');
    await p.evaluate(() => window.poser({ l: 120 })); await comparer('2a. le conteneur rétrécit');
    await p.evaluate(() => window.poser({ l: 260 })); await comparer('2b. puis s\'élargit');
    await p.evaluate(() => window.poser({ vu: false })); await p.evaluate(() => window.poser({ vu: true })); await comparer('3a. démonté puis remonté au même texte');
    await p.evaluate(() => window.poser({ gele: true })); await p.evaluate(() => window.poser({ gele: false })); await comparer('3b. écran gardé qui revient (mêmes éléments, même largeur)');
    await p.evaluate(() => window.poser({ gele: true })); await p.evaluate(() => window.poser({ l: 110 })); await p.evaluate(() => window.poser({ gele: false })); await comparer('3c. écran gardé qui revient à une autre largeur');
    await p.evaluate(() => window.poser({ textes: ['Nouveau texte bien plus long que la largeur de la colonne', 'Court', 'Puma Suede Classic bleue 43 · à retirer avant mardi'] })); await comparer('4. texte changé');
    // 5. Mises en page forcées au remontage (même texte, même largeur), version neuve seule.
    const forcees = await p.evaluate(() => {
      window.poser({ gele: true });
      const av = document.getElementById('avant'); av.style.display = 'none';
      let sale = false, n = 0;
      const obs = new MutationObserver(() => { sale = true; }); obs.observe(document.getElementById('neuf'), { subtree: true, childList: true, attributes: true, characterData: true });
      const d = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth');
      Object.defineProperty(Element.prototype, 'clientWidth', { configurable: true, get() { const r = obs.takeRecords(); if (r.length) sale = true; if (sale && this.closest && this.closest('#neuf')) { n++; sale = false; } return d.get.call(this); } });
      window.poser({ gele: false });
      return new Promise((res) => setTimeout(() => { obs.disconnect(); Object.defineProperty(Element.prototype, 'clientWidth', d); av.style.display = ''; res(n); }, 200));
    });
    ok(forcees <= 1, `5. retour d'un écran gardé au même texte : ${forcees} mise(s) en page forcée(s) (au plus 1, toutes les lignes lues ensemble)`);
  } finally { await nav.close(); }
  console.log(`${n} contrôles réussis, ${ko} en échec${MUT ? ' (MUTATION : rouge attendu)' : ''}`);
  if (ko) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exitCode = 1; });
