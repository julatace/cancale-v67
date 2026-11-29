// ════════════════════════════════════════════════════════════════════════════
//  OUTIL (28 nov., boutons-donnees-2) — D'OÙ vient un style rendu ?
//  `node scripts/bancs/_origine-style.cjs '?tab=annonces' '.n-ar-rapide' border-radius,font-size,font-weight [390|1512] [sombre]`
//  Ouvre l'écran sur la base inventée des bancs (ecrans-verre-2.baseFiches, garde réseau), prend le 1er élément qui
//  correspond et liste, pour chaque propriété, les règles CSS qui la posent (fichier de la feuille servie, sélecteur,
//  valeur, couche @layer, !important) dans l'ordre de la cascade (CDP CSS.getMatchedStylesForNode). Sert à corriger la
//  règle FAUTIVE plutôt qu'à empiler une surcharge de plus. `BANC_DIST` / `BANC_PORT` comme les autres bancs ;
//  `SANS_SESSION=1` : l'écran de connexion ; `EVT='["nom", detail]'` / `CLIC=<sélecteur>` / `N=<rang>` : quoi ouvrir, quel élément.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const E = require('./ecrans-verre-2.cjs');
const [url = '?tab=journee', sel = 'button', props = 'border-radius', Wt = '390', th = 'clair'] = process.argv.slice(2);
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    const o = await P.ouvrir(nav, { W: Number(Wt), sombre: th === 'sombre', b: E.baseFiches(), url: '/' + url, api: B.apiVolume });
    await o.pg.evaluate(() => { try { localStorage.setItem('vrm_design_v2', '1'); } catch (_) {} });
    if (process.env.SANS_SESSION === '1') {   // l'écran de connexion (porte des bancs écartée), « Se connecter » touché
      await o.pg.evaluate(() => { try { localStorage.setItem('vrm_banc_sans_session', '1'); localStorage.removeItem('vrm_session'); localStorage.removeItem('vrm_acces_direct'); } catch (_) {} });
      await o.pg.reload({ waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(3000);
      await o.pg.getByText('Se connecter', { exact: true }).first().click({ timeout: 8000 }).catch(() => {}); await o.pg.waitForTimeout(1500);
    } else { await o.pg.reload({ waitUntil: 'domcontentloaded' }); await P.pret(o.pg); }
    if (process.env.EVT) { const [nom, detail] = JSON.parse(process.env.EVT); await o.pg.evaluate((x) => window.dispatchEvent(new CustomEvent(x[0], { detail: x[1] })), [nom, detail]); await o.pg.waitForTimeout(2500); }
    if (process.env.CLIC) { await o.pg.locator(process.env.CLIC).first().click({ timeout: 4000 }).catch(() => {}); await o.pg.waitForTimeout(2500); }
    const cdp = await o.ctx.newCDPSession(o.pg);
    await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
    const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: sel });
    console.log(`${nodeIds.length} élément(s) pour ${sel}`);
    const id = nodeIds[Number(process.env.N || 0)]; if (!id) return;
    const feuilles = new Map();
    const m = await cdp.send('CSS.getMatchedStylesForNode', { nodeId: id });
    const calc = await cdp.send('CSS.getComputedStyleForNode', { nodeId: id });
    for (const p of props.split(',')) {
      const v = (calc.computedStyle.find((x) => x.name === p) || {}).value;
      console.log(`\n── ${p} = ${v}`);
      const regles = [...(m.matchedCSSRules || [])].reverse();
      for (const r of regles) {
        const d = r.rule.style.cssProperties.filter((x) => (x.name === p || p.startsWith(x.name + '-') || (x.name === 'font' && /^font-/.test(p)) || (x.name === 'border-radius' && /radius/.test(p))) && x.value);
        if (!d.length) continue;
        const sid = r.rule.styleSheetId; let src = feuilles.get(sid);
        if (src === undefined && sid) { try { const h = await cdp.send('CSS.getStyleSheetText', { styleSheetId: sid }); src = h.text.slice(0, 0); } catch (_) {} feuilles.set(sid, src); }
        const couche = (r.rule.layers || []).map((l) => l.text).join('/');
        console.log(`  ${d.map((x) => x.name + ': ' + x.value + (x.important ? ' !important' : '')).join(' ; ')}   ⟵ ${r.rule.selectorList.text.slice(0, 160)}${couche ? '  @layer ' + couche : ''}  [${r.rule.origin}]`);
      }
      const inl = m.inlineStyle && m.inlineStyle.cssProperties.filter((x) => x.name === p && x.value);
      if (inl && inl.length) console.log('  EN LIGNE : ' + inl.map((x) => x.value).join(' ; '));
    }
    await o.ctx.close();
  } finally { await nav.close(); P.srv.close(); }
})();
