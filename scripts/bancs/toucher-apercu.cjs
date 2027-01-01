// ════════════════════════════════════════════════════════════════════════════
//  UN TOUCHER SUR L'APERÇU D'UN ONGLET (1er janv. 2027) — la vraie règle (src/toucherCopie.js) dans un vrai navigateur, sur une page réduite à
//  l'essentiel : l'écran QUITTÉ dessous, la copie de l'écran VISÉ dessus, la barre d'onglets, puis l'écran vrai. Aucune construction nécessaire.
//    A1  le doigt ne traverse pas l'aperçu : aucun bouton de l'écran quitté ne reçoit rien (même placé au même endroit) ;
//    A2  le bouton touché s'enfonce tout de suite ;
//    A3  refait UNE fois sur le même bouton du même article de l'écran visé, seulement quand cet écran est montré ;
//    A4  la copie qui prend la suite de l'aperçu apprend qu'on l'a touchée (elle cède la place plus tôt) ;
//    A5  un geste qui engage (Supprimer, Envoyer…) n'est jamais refait ; un article disparu : rien ;
//    A6  la vraie barre d'onglets reste vivante sous l'aperçu, et y toucher oublie le toucher retenu ;
//    A7  un jumeau de l'écran quitté (même bouton, même article) n'est jamais touché à sa place.
//  Lancer : node scripts/bancs/toucher-apercu.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), R = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(R, 'node_modules', 'playwright'));
const LU = fs.readFileSync(path.join(R, 'src/toucherCopie.js'), 'utf8');
const rang = (id, nom, clef) => `<div data-ligne="v:${id}" style="height:60px"><button data-g="${clef}" style="width:360px;height:56px">${nom}</button></div>`;
async function jouer(nav, code) {
  const rouges = []; const t = (c, m) => { if (!c) rouges.push(m); };
  const neuf = async ({ vise, vrai = vise, quitte = rang(900009, 'Supprimer de VRM', 'x') + rang(900008, 'Supprimer de VRM', 'x') }) => {
    const pg = await nav.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await pg.setContent(`<meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><div id="root" class="vrm-app-shell"><div id="zone"><div data-attente-ecran="annonces" data-attente="pret"><div>${quitte}</div></div></div><nav data-n-onglets style="position:fixed;bottom:0;left:0;right:0;height:60px;z-index:5"><button id="barre" style="width:100px;height:50px">Stock</button></nav></div></body>`);
    await pg.evaluate(() => { window.__clics = []; window.__touchees = []; document.getElementById('root').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) window.__clics.push((b.closest('[data-attente-ecran]') || { getAttribute: () => 'barre' }).getAttribute('data-attente-ecran') + ':' + b.textContent + ':' + ((b.closest('[data-ligne]') || { getAttribute: () => '' }).getAttribute('data-ligne'))); }); for (const g of ['pointerdown', 'touchstart']) document.getElementById('root').addEventListener(g, (e) => { if (e.target.closest('#zone')) window.__clics.push(g); }); window.addEventListener('vrm:copie-touchee', (e) => window.__touchees.push(e.detail.ecran)); });
    await pg.addScriptTag({ type: 'module', content: code }); await pg.waitForTimeout(60);
    await pg.evaluate((h) => { const d = document.createElement('div'); d.id = 'vrm-apercu'; d.setAttribute('inert', ''); d.setAttribute('data-apercu-instant', 'ventes'); d.style.cssText = 'position:fixed;inset:0;z-index:59;pointer-events:none;background:#fff'; d.innerHTML = `<div data-copie-ecran="ventes"><div class="vrm-ce-contenu">${h}</div></div>`; document.body.appendChild(d); }, vise);
    return { pg, clics: () => pg.evaluate(() => window.__clics), touchees: () => pg.evaluate(() => window.__touchees), enfonce: () => pg.evaluate(() => !!document.querySelector('[data-touche]')),
      // l'aperçu s'en va : l'écran visé attend derrière SA copie, puis se montre
      attente: () => pg.evaluate(([h, v]) => { document.getElementById('vrm-apercu').remove(); document.getElementById('zone').innerHTML = `<div data-attente-ecran="ventes" data-attente="instantane"><div data-copie-ecran="ventes"><div class="vrm-ce-contenu">${h}</div></div><div class="vrm-attente-cache" style="position:absolute;visibility:hidden">${v}</div></div>`; }, [vise, vrai]),
      pret: () => pg.evaluate((v) => { const a = document.getElementById('vrm-apercu'); if (a) a.remove(); document.getElementById('zone').innerHTML = `<div data-attente-ecran="ventes" data-attente="pret"><div>${v}</div></div>`; }, vrai) }; };
  const V = rang(900001, 'Ouvrir', 'ouvrir') + rang(900002, 'Ouvrir', 'ouvrir');
  { const x = await neuf({ vise: V }); await x.pg.touchscreen.tap(100, 90); await x.pg.waitForTimeout(40); t(await x.enfonce(), 'A2 le bouton touché s’enfonce tout de suite'); await x.pg.waitForTimeout(250); t((await x.clics()).length === 0, 'A1 rien ne traverse l’aperçu ' + JSON.stringify(await x.clics()));
    const n0 = (await x.touchees()).length; await x.attente(); await x.pg.waitForTimeout(250); t((await x.clics()).length === 0, 'A3a pas avant que l’écran vrai soit montré'); t((await x.touchees()).length === n0 + 1, 'A4 la copie suivante apprend qu’on l’a touchée, une fois'); await x.pret(); await x.pg.waitForTimeout(300); const c = await x.clics(); t(c.length === 1 && c[0] === 'ventes:Ouvrir:v:900002', 'A3 refait une fois, même bouton, même article ' + JSON.stringify(c)); await x.pg.close(); }
  { const x = await neuf({ vise: rang(900002, 'Supprimer', 'sup') }); await x.pg.touchscreen.tap(100, 30); await x.pg.waitForTimeout(60); await x.pret(); await x.pg.waitForTimeout(300); t((await x.clics()).length === 0, 'A5 un geste qui engage n’est jamais refait ' + JSON.stringify(await x.clics())); await x.pg.close(); }
  { const x = await neuf({ vise: V, vrai: rang(900001, 'Ouvrir', 'ouvrir') }); await x.pg.touchscreen.tap(100, 90); await x.pg.waitForTimeout(60); await x.pret(); await x.pg.waitForTimeout(300); t((await x.clics()).length === 0, 'A5b l’article n’y est plus : rien ' + JSON.stringify(await x.clics())); await x.pg.close(); }
  { const x = await neuf({ vise: V }); await x.pg.touchscreen.tap(100, 90); await x.pg.waitForTimeout(60); await x.pg.touchscreen.tap(50, 815); await x.pg.waitForTimeout(60); const c1 = await x.clics(); await x.pret(); await x.pg.waitForTimeout(300); const c = await x.clics(); t(c1.length === 1 && /^barre:Stock/.test(c1[0]) && c.length === 1, 'A6 la barre vit, et oublie le toucher retenu ' + JSON.stringify(c)); await x.pg.close(); }
  { const x = await neuf({ vise: V, quitte: V }); await x.pg.touchscreen.tap(100, 90); await x.pg.waitForTimeout(350); t((await x.clics()).length === 0, 'A7 le jumeau de l’écran quitté n’est jamais touché ' + JSON.stringify(await x.clics())); await x.pg.close(); }
  return rouges;
}
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] }); let ko = 0;
  const r = await jouer(nav, LU); for (const m of r) console.log('❌ ' + m); ko += r.length; if (!r.length) console.log('✅ toucher-apercu : A1 à A7 verts');
  if (process.argv.includes('--prouve')) for (const [nom, a, b, attendu, a2] of [['traverse', "e.stopPropagation(); if (g === 'click'", "if (g === 'click'", 'A1'], ['sur l’écran quitté', "  if (a.copie.isConnected && a.copie.closest(APERCU)) return;\n", '', 'A7'], ['trop tôt', "return; } if (!document.querySelector(`[data-attente-ecran", "} if (!document.querySelector(`[data-attente-ecran", 'A3a', " || e.closest('.vrm-attente-cache')"], ['engage refait', 'if (a.engage) {', 'if (false) {', 'A5'], ['barre morte', 'cible.closest(BARRES) ? null : a', 'false ? null : a', 'A6'], ['pas redit', 'a.redit = true; annoncer(a.ecran);', 'a.redit = true;', 'A4']]) {
    if (!LU.includes(a)) { ko++; console.log('❌ mutation introuvable : ' + nom); continue; } const m = await jouer(nav, LU.replace(a, b).replace(a2 || '\u0000', '')); const vu = m.some((x) => x.startsWith(attendu)); if (!vu) ko++; console.log(`${vu ? '✅' : '❌'} mutation « ${nom} » ⇒ ${vu ? 'rouge' : 'PAS VUE ' + m.join(' | ')}`); }
  await nav.close(); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc arrêté : ' + (e && e.stack || e)); process.exit(1); });
