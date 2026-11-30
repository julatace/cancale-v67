// ════════════════════════════════════════════════════════════════════════════
//  LES RANGÉES DÉFILANTES NE RELISENT QUE CE QUI A BOUGÉ (28 nov., vitesse-2) — src/rangeesDefilantes.js
//
//  Le fondu du bord droit (`data-defile="suite"`) se pose sur une rangée qui DÉBORDE, comme avant ; mais une
//  modification de la page ne relit plus TOUTES les rangées (querySelectorAll + mesure de chacune) : seulement
//    1. une rangée ajoutée (ou contenue dans ce qui est ajouté) ;
//    2. une rangée dont le CONTENU change (elle se met à déborder / ne déborde plus) ;
//    3. une rangée dont la BOÎTE change de taille (ResizeObserver) ;
//    4. les rangées d'un écran gardé caché (`data-ecran-cache`) : jamais mesurées tant qu'il est caché, jugées quand il
//       se montre ;
//    5. un changement AILLEURS dans la page (hors de toute rangée) ne mesure AUCUNE rangée.
//  `MUTATION=1` : la source d'avant (git HEAD~ du lot) ⇒ le contrôle 5 doit rougir.
//    node scripts/tests/rangees-defilantes-interface.cjs
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { build } = require('esbuild'), { chromium } = require('playwright');
const MUT = process.env.MUTATION === '1';
(async () => {
  const root = path.resolve(__dirname, '../..');
  let entree = './src/rangeesDefilantes.js';
  if (MUT) {
    // L'ancienne version : toutes les rangées relues à chaque changement de la page.
    const src = fs.readFileSync(path.join(root, 'src/rangeesDefilantes.js'), 'utf8')
      .replace("new MutationObserver(surMutations).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-ecran-cache'] });", 'new MutationObserver(toutJuger).observe(document.body, { childList: true, subtree: true });');
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'rangees-')); entree = path.join(d, 'r.js'); fs.writeFileSync(entree, src);
  }
  const js = await build({ stdin: { resolveDir: root, contents: `import { suivreRangeesDefilantes } from ${JSON.stringify(entree)}; window.suivre = suivreRangeesDefilantes;` }, bundle: true, write: false, format: 'iife', logLevel: 'silent' });
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
  let n = 0, ko = 0; const ok = (v, m) => { if (v) { n++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m); } };
  try {
    const p = await nav.newPage({ viewport: { width: 390, height: 700 } });
    await p.setContent(`<style>.vrm-rangee{display:flex;overflow-x:auto;width:200px;white-space:nowrap}.vrm-rangee span{flex:none;width:80px}</style><div id="ailleurs"></div><div id="hote"></div>`);
    await p.addScriptTag({ content: js.outputFiles[0].text });
    // Compter les mesures : scrollWidth lu sur une rangée.
    await p.evaluate(() => {
      window.__mesures = 0;
      const d = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollWidth');
      Object.defineProperty(Element.prototype, 'scrollWidth', { configurable: true, get() { if (this.classList && this.classList.contains('vrm-rangee')) window.__mesures++; return d.get.call(this); } });
      window.suivre();
    });
    const attendre = () => p.waitForTimeout(700);
    const etat = (id) => p.evaluate((id) => document.getElementById(id).getAttribute('data-defile'), id);
    // 1. Rangée ajoutée qui déborde (4 × 80 px dans 200 px), dans un bloc ajouté.
    await p.evaluate(() => { const b = document.createElement('section'); b.innerHTML = '<div class="vrm-rangee" id="r1"><span>a</span><span>b</span><span>c</span><span>d</span></div><div class="vrm-rangee" id="r2"><span>a</span></div>'; document.getElementById('hote').appendChild(b); });
    await attendre();
    ok(await etat('r1') === 'suite' && await etat('r2') === null, `1. rangée ajoutée : celle qui déborde a son fondu, celle qui tient n'en a pas (${await etat('r1')} / ${await etat('r2')})`);
    // 2. Le contenu change : r2 se met à déborder, r1 ne déborde plus.
    await p.evaluate(() => { const r2 = document.getElementById('r2'); for (let i = 0; i < 4; i++) { const s = document.createElement('span'); s.textContent = 'x'; r2.appendChild(s); } const r1 = document.getElementById('r1'); while (r1.children.length > 1) r1.lastElementChild.remove(); });
    await attendre();
    ok(await etat('r1') === null && await etat('r2') === 'suite', `2. contenu changé : le fondu suit (${await etat('r1')} / ${await etat('r2')})`);
    // 3. La boîte change : r2 s'élargit et tient en entier.
    await p.evaluate(() => { document.getElementById('r2').style.width = '600px'; });
    await attendre();
    ok(await etat('r2') === null, `3. boîte élargie : plus de fondu (${await etat('r2')})`);
    // 4. Écran gardé caché : pas mesuré tant qu'il est caché, jugé quand il se montre.
    await p.evaluate(() => { const e = document.createElement('div'); e.id = 'ecran'; e.setAttribute('data-ecran-cache', ''); e.innerHTML = '<div class="vrm-rangee" id="r3"><span>a</span><span>b</span><span>c</span><span>d</span></div>'; document.body.appendChild(e); });
    await attendre();
    const cache = await etat('r3');
    await p.evaluate(() => document.getElementById('ecran').removeAttribute('data-ecran-cache'));
    await attendre();
    ok(cache === null && await etat('r3') === 'suite', `4. écran gardé : rien tant qu'il est caché, fondu quand il se montre (${cache} → ${await etat('r3')})`);
    // 5. Un changement ailleurs (hors de toute rangée) : aucune rangée mesurée.
    await p.evaluate(() => { window.__mesures = 0; });
    for (let i = 0; i < 5; i++) { await p.evaluate((i) => { const s = document.createElement('p'); s.textContent = 'ligne ' + i; document.getElementById('ailleurs').appendChild(s); }, i); await p.waitForTimeout(120); }
    await attendre();
    const m = await p.evaluate(() => window.__mesures);
    ok(m === 0, `5. cinq changements ailleurs dans la page : ${m} mesure(s) de rangée (attendu 0)`);
  } finally { await nav.close(); }
  console.log(`${n} contrôles réussis, ${ko} en échec${MUT ? ' (MUTATION : rouge attendu)' : ''}`);
  if (ko) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exitCode = 1; });
