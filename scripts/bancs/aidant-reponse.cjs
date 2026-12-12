require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC — « PARTAGER LE STOCK AVEC UN AIDANT » NE FAIT PLUS TOMBER PARAMÈTRES (12 déc.)
//  node scripts/bancs/aidant-reponse.cjs
//
//  Rend le VRAI src/PartageAidant.jsx (empaqueté par esbuild, sans le reste de l'app) dans Chromium, avec des
//  réponses de `/api/compte?mode=aidant` de chaque forme :
//    · `{ ok: true }` SANS `liens` (ce qui faisait lire `undefined.length` et tomber tout l'écran Paramètres)
//      ⇒ « pas su » (`data-partage-aidant="passu"`, « — » dit), jamais une liste vide, aucune erreur ;
//    · `liens` qui n'est pas une liste, `null`, une réponse refusée ⇒ « pas su » ;
//    · une vraie réponse (2 liens) ⇒ 2 rangées ;
//    · après un geste, une réponse sans `liens` ⇒ l'erreur est dite, la liste lue reste, rien ne tombe.
//  Rouge sur le code d'avant (l'écran tombe, `data-partage-aidant` absent).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const RACINE = process.env.BANC_RACINE || path.join(__dirname, '..', '..');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const esbuild = require(path.join(__dirname, '..', '..', 'node_modules', 'esbuild'));

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && d !== '' ? ' — ' + String(d).slice(0, 220) : '')); };

const ENTREE = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { PartageAidant } from ${JSON.stringify(path.join(RACINE, 'src', 'PartageAidant.jsx'))};
class Garde extends React.Component {
  constructor(p) { super(p); this.state = { e: null }; }
  static getDerivedStateFromError(e) { return { e }; }
  render() { return this.state.e ? React.createElement('div', { 'data-tombe': String(this.state.e && this.state.e.message) }) : this.props.children; }
}
const Bouton = ({ children, occupe, variante, ...p }) => React.createElement('button', { type: 'button', ...p }, children);
const Segmente = () => null;
window.monter = (get, post) => {
  const el = document.getElementById('r'); el.innerHTML = '';
  const appel = (m) => Promise.resolve(m === 'GET' ? get : post);
  const vue = () => ({ items: [{ id: 1 }, { id: 2 }] });
  createRoot(el).render(React.createElement(Garde, null, React.createElement(PartageAidant, { appel, vue, Bouton, Segmente })));
};`;

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-aidant-'));
  let nav;
  try {
    const entree = path.join(dir, 'entree.jsx');
    fs.writeFileSync(entree, ENTREE);
    const r = await esbuild.build({ entryPoints: [entree], bundle: true, write: false, format: 'iife', jsx: 'automatic', loader: { '.js': 'jsx', '.jsx': 'jsx' },
      define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' }, nodePaths: [path.join(__dirname, '..', '..', 'node_modules')], logLevel: 'silent' });
    const code = r.outputFiles[0].text;
    nav = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
    const pg = await nav.newPage();
    const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
    await pg.setContent('<div id="r"></div>');
    await pg.addScriptTag({ content: code });
    const lire = () => pg.evaluate(() => { const w = document.querySelector('[data-partage-aidant]'); const t = document.querySelector('[data-tombe]');
      return { etat: w ? w.getAttribute('data-partage-aidant') : null, tombe: t ? t.getAttribute('data-tombe') : null, passu: !!document.querySelector('[data-aidant-passu]'), liens: document.querySelectorAll('[data-aidant-lien]').length, erreur: !!document.querySelector('[data-aidant-erreur]'), texte: (w || document.body).innerText }; });
    const cas = async (get, post) => { await pg.evaluate(([g, p]) => window.monter(g, p), [get, post]); await pg.waitForTimeout(250); return lire(); };

    for (const [nom, rep] of [['{ ok: true } sans liens', { ok: true }], ['liens qui n’est pas une liste', { ok: true, liens: { a: 1 } }], ['réponse nulle', null], ['réponse refusée', { ok: false }]]) {
      const x = await cas(rep, null);
      dit(!x.tombe && x.etat === 'passu' && x.passu && x.liens === 0 && /—/.test(x.texte), `${nom} ⇒ « pas su », dit, rien ne tombe`, JSON.stringify(x).slice(0, 200));
    }
    const bon = { ok: true, liens: [{ id: 'a1', url: 'https://vrm.center/aidant#x', exp: Date.now() + 864e5 }, { id: 'b2', url: 'https://vrm.center/aidant#y', exp: Date.now() + 2 * 864e5 }] };
    const v = await cas(bon, { ok: true });
    dit(!v.tombe && v.etat === '2' && v.liens === 2, 'vraie réponse ⇒ 2 liens rendus', JSON.stringify(v).slice(0, 160));
    await pg.click('[data-aidant-couper="a1"]');
    await pg.waitForTimeout(250);
    const apres = await lire();
    dit(!apres.tombe && apres.erreur && apres.liens === 2 && apres.etat === '2', 'geste dont la réponse n’a pas de liens ⇒ erreur dite, la liste lue reste, rien ne tombe', JSON.stringify(apres).slice(0, 160));
    dit(erreurs.length === 0, 'aucune erreur JavaScript', erreurs.join(' | '));
  } catch (e) { dit(false, 'le banc s’exécute', e && e.message); }
  finally { if (nav) await nav.close(); fs.rmSync(dir, { recursive: true, force: true }); }
  console.log(`\n${ko ? '❌' : '✅'} aidant-reponse : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
