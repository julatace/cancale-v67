// ════════════════════════════════════════════════════════════════════════════
//  BANC libelles-entiers (17 déc., finitions — « à 390, rien ne doit être coupé »)
//
//  La base de démonstration v4 (inventée) avec un second compte jamais lu : le porte-monnaie d'Aujourd'hui est PARTIEL
//  (1 compte sur 2). Sur la vraie app (design par défaut), à 390 px, sombre et clair :
//    L1 · aucune case d'Aujourd'hui (`.n-v4-case` : valeur, libellé, 2ᵉ ligne) n'est tronquée (scrollWidth > clientWidth) ;
//    L2 · le libellé reste court (« En attente », « Disponible ») et la couverture est dite en 2ᵉ ligne (« 1 compte sur 2 ») ;
//         2ᵉ ligne discrète : la couleur du libellé (pas un gris plus fort) ;
//    L3 · la case garde sa hauteur (97 px) : la ligne en plus ne pousse rien.
//  Sur origin/main : « En attente · 1/2 co… » ⇒ L1 et L2 rouges. `BANC_DIST=…` pour juger un autre build ; captures dans SHOTS.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const OUT = process.env.SHOTS || path.join(__dirname, '..', '..', 'shots', 'libelles-entiers');
fs.mkdirSync(OUT, { recursive: true });
let ko = 0, vu = 0;
const dit = (c, l, d) => { vu++; console.log(`  ${c ? '✅' : '❌'} ${l}${!c && d !== undefined ? ' — ' + JSON.stringify(d) : ''}`); if (!c) ko++; };

function partielle() {
  const b = fabriquerDemo();
  b.accounts.push({ id: 1001, vinted_user_id: '3150000001', login: 'second_compte', domain: 'www.vinted.fr', updated_at: new Date().toISOString(), created_at: new Date(Date.now() - 300 * 86400000).toISOString(), anon_id: 'y', owner: null });
  return b;
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  for (const sombre of [true, false]) {
    const nom = `390 ${sombre ? 'sombre' : 'clair'}`;
    let o = null;
    try {
      o = await P.ouvrir(nav, { W: 390, sombre, b: partielle(), url: '/?tab=journee' });
      await P.pret(o.pg).catch(() => {});
      // L'état prêt : les deux cases du porte-monnaie portent leur montant (plus d'os d'attente).
      const pret = await o.pg.waitForFunction(() => { const c = [...document.querySelectorAll('[data-pm-case]')]; return c.length === 2 && c.every((x) => !x.querySelector('.n-v4-os')); }, null, { timeout: 30000 }).then(() => true).catch(() => false);
      dit(pret, `${nom} : le porte-monnaie d'Aujourd'hui est rendu (deux cases, montants lus)`);
      if (!pret) { await o.pg.screenshot({ path: path.join(OUT, `journee-390-${sombre ? 'sombre' : 'clair'}.png`) }); continue; }
      await o.pg.evaluate(() => document.fonts && document.fonts.ready);
      const r = await o.pg.evaluate(() => {
        const coupes = [];
        for (const c of document.querySelectorAll('.vrm-main .n-v4-case')) {
          if (!c.getClientRects().length) continue;
          for (const x of c.querySelectorAll('.n-v4-case-v, .n-v4-case-l, .n-v4-case-s')) {
            if (x.scrollWidth > x.clientWidth + 1) coupes.push({ t: x.textContent.trim(), s: x.scrollWidth, c: x.clientWidth });
          }
        }
        const pm = [...document.querySelectorAll('[data-pm-case]')].map((c) => ({ cle: c.getAttribute('data-pm-case'), partiel: c.getAttribute('data-pm-partiel'),
          l: (c.querySelector('.n-v4-case-l') || {}).textContent || '', s: (c.querySelector('.n-v4-case-s') || {}).textContent || '',
          discret: !c.querySelector('.n-v4-case-s') || getComputedStyle(c.querySelector('.n-v4-case-s')).color === getComputedStyle(c.querySelector('.n-v4-case-l')).color, h: Math.round(c.getBoundingClientRect().height) }));
        return { coupes, pm };
      });
      dit(!r.coupes.length, `L1 ${nom} : aucune case d'Aujourd'hui tronquée`, r.coupes);
      const att = r.pm.find((x) => x.cle === 'attente'), dsp = r.pm.find((x) => x.cle === 'dispo');
      dit(!!att && att.partiel === '1', `${nom} : la base sert bien un porte-monnaie partiel`, r.pm);
      dit(!!att && !!dsp && att.l.trim() === 'En attente' && dsp.l.trim() === 'Disponible', `L2 ${nom} : libellés courts (« ${att && att.l} », « ${dsp && dsp.l} »)`, r.pm);
      dit(!!att && /^1 compte sur 2$/.test(att.s.trim()), `L2 ${nom} : la couverture en 2ᵉ ligne (« ${att && att.s} »)`, r.pm);
      dit(r.pm.every((x) => x.discret), `L2 ${nom} : la 2ᵉ ligne est discrète (le gris du libellé, pas plus claire)`, r.pm);
      dit(r.pm.every((x) => x.h === 97), `L3 ${nom} : les cases gardent 97 px`, r.pm.map((x) => x.h));
      await o.pg.locator('[data-v2-bloc="portemonnaie"]').scrollIntoViewIfNeeded().catch(() => {});
      await o.pg.screenshot({ path: path.join(OUT, `journee-390-${sombre ? 'sombre' : 'clair'}.png`) });
    } catch (e) { dit(false, `${nom} : le banc a tourné`, String(e.message).slice(0, 160)); }
    finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  await nav.close(); P.srv.close();
  console.log(`\n${ko ? '❌' : '✅'} libelles-entiers : ${vu - ko} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
