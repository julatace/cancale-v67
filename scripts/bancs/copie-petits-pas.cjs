// ════════════════════════════════════════════════════════════════════════════
//  LA PRISE D'UNE COPIE NE TOMBE JAMAIS SUR UN TOUCHER (1er janv. 2027) — le vrai code (src/copieEcran.js, src/calculMorceaux.js) dans un vrai navigateur,
//  processeur ×4, sur un écran inventé de 350 rangées. Aucune construction de l'app nécessaire.
//    P1  d'un trait, la prise bloque le fil (sinon le banc ne prouve rien) ;
//    P2  par petits pas, aucune tâche de plus de 50 ms tant qu'elle copie, et le doigt est servi entre deux pas ;
//    P3  la même copie, au caractère près ;
//    P4  arrêtée (`encore` faux) : rien n'est rendu.
//    P5  la page d'Argent copiée à côté de ses Factures cachées reste VISIBLE sous la vraie feuille de style (argent-v2.css) : l'ombre d'un bloc garde son `hidden`.
//  Lancer : node scripts/bancs/copie-petits-pas.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), R = path.join(__dirname, '..', '..'), { chromium } = require(path.join(R, 'node_modules', 'playwright')), esbuild = require(path.join(R, 'node_modules', 'esbuild'));
(async () => {
  const js = esbuild.buildSync({ stdin: { contents: "export { capturerCopie, capturerParPas } from './src/copieEcran.js'; export { parMorceaux } from './src/calculMorceaux.js';", resolveDir: R }, bundle: true, write: false, format: 'iife', globalName: 'K', loader: { '.js': 'jsx' }, define: { 'import.meta.env': '{}' } }).outputFiles[0].text;
  const code = process.env.SANS_HIDDEN === '1' ? js.replace(/"hidden",\s*"role"/, '"role"') : js; if (process.env.SANS_HIDDEN === '1' && code === js) throw new Error('mutation sans prise');
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] }); const pg = await nav.newPage({ viewport: { width: 390, height: 844 } }); let ko = 0; const dit = (c, m) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m); };
  await pg.route('http://banc.local/', (r) => r.fulfill({ contentType: 'text/html', body: '<body></body>' })); await pg.goto('http://banc.local/');
  await pg.evaluate(() => { const L = []; for (let i = 0; i < 350; i++) L.push(`<div class="n-rangee" data-fiche-ligne="v:${900000 + i}" style="height:4px;overflow:hidden"><span class="a"><b data-titre="">Article ${i}</b><i>${i},00 €</i></span><button type="button" data-g="ouvrir" aria-label="Ouvrir"><svg viewBox="0 0 10 10"><path d="M1 1h8"></path></svg></button><em style="color:rgb(${i % 255},0,0)">En route</em></div>`);
    document.body.innerHTML = `<div class="vrm-app-shell"><header><h1>Ventes</h1><button>Menu</button></header><div class="vrm-main"><div id="ecran">${L.join('')}</div></div></div>`; });
  await pg.addScriptTag({ content: code }); const cdp = await pg.context().newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const r = await pg.evaluate(async (bloc) => { const r0 = document.getElementById('ecran'), coque = document.querySelector('.vrm-app-shell'), o = { owner: 'u', ecran: 'ventes', ctx: 'c', maintenant: 1, largeur: 390, theme: '', coque };
    K.capturerCopie(r0, o); const t0 = performance.now(); const A = K.capturerCopie(r0, o); const trait = performance.now() - t0;
    let pire = 0, servis = 0, der = performance.now(), fini = false; const ch = new MessageChannel(); ch.port1.onmessage = () => { const t = performance.now(); pire = Math.max(pire, t - der); der = t; servis++; if (!fini) ch.port2.postMessage(0); }; ch.port2.postMessage(0);
    const B = await K.parMorceaux(K.capturerParPas(r0, o), { budgetMs: bloc ? 1e9 : 6 }); fini = true; await new Promise((z) => setTimeout(z, 30));
    let n = 0; const C = await K.parMorceaux(K.capturerParPas(r0, o), { budgetMs: 6, encore: () => ++n < 3 });
    return { trait, pire, servis, pareil: !!A && !!A.html && !!A.coque && JSON.stringify(A) === JSON.stringify(B), taille: A && A.html.length, arrete: C === undefined }; }, process.env.BLOC === '1');
  dit(r.trait > 60, `P1 d'un trait : ${Math.round(r.trait)} ms (${r.taille} caractères)`); dit(r.pire <= 50 && r.servis > 5, `P2 par petits pas : pire tâche ${Math.round(r.pire)} ms, ${r.servis} passages rendus à la page`); dit(r.pareil, 'P3 la même copie, au caractère près'); dit(r.arrete, 'P4 arrêtée en route : rien n’est rendu');
  await pg.addStyleTag({ content: require('fs').readFileSync(path.join(R, 'src', 'designV2', 'argent-v2.css'), 'utf8') });
  const h = await pg.evaluate(() => { document.body.innerHTML = '<div id="vrai" class="vrm-attente-pret"><div class="vrm-finance-page"><p style="height:80px">1 234 €</p><div class="vrm-argent-partie" data-argent-vue="factures" hidden><p>Factures</p></div></div></div>';
    const v = document.getElementById('vrai'), c = K.capturerCopie(v, { owner: 'u', ecran: 'compta', maintenant: 1, largeur: 390 }), d = document.createElement('div'); d.className = 'vrm-attente-pret'; d.innerHTML = c ? c.html : ''; document.body.append(d); return { vrai: v.offsetHeight, copie: d.offsetHeight }; });
  dit(h.vrai >= 80 && h.copie === h.vrai, `P5 Argent, Factures cachées : écran ${h.vrai} px, copie ${h.copie} px`);
  await nav.close();
  if (process.argv.includes('--prouve')) { const x = require('child_process').spawnSync(process.execPath, [__filename], { env: { ...process.env, BLOC: '1' }, encoding: 'utf8' }); dit(/❌ P2/.test(x.stdout), 'mutation « d’un bloc » ⇒ P2 rouge'); const y = require('child_process').spawnSync(process.execPath, [__filename], { env: { ...process.env, SANS_HIDDEN: '1' }, encoding: 'utf8' }); dit(/❌ P5/.test(y.stdout), 'mutation « `hidden` perdu » ⇒ P5 rouge'); }
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc arrêté : ' + (e && e.stack || e)); process.exit(1); });
