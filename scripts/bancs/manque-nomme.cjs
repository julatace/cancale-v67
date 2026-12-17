// ════════════════════════════════════════════════════════════════════════════
//  BANC manque-nomme (17 déc., finitions — Julien : « fais pas le inférieur ou égal »)
//
//  La base de démonstration v4 (inventée) rendue INCOMPLÈTE : 3 ventes de la semaine sans montant lu, un second compte
//  jamais lu. Sur la vraie app (design par défaut, `BANC_DESIGN_V2=defaut`) :
//    B1 · le héros d'Aujourd'hui dit « Vendu cette semaine » (plus « · pas tout lu ») et la somme connue ;
//    B2 · sa ligne du dessous NOMME le manque (`data-v4-manque` : « +3 sans montant · 1 compte pas lu »), visible et entière ;
//    B3 · aucun « ≥ » ni « pas tout lu » visible sur Aujourd'hui ;
//    B4 · Argent : la rangée Bénéfice avec des prix manquants ne dit pas « au moins » (le manque est sur la ligne dessous).
//  Captures : 390 sombre, 390 clair, 1512 sombre (SHOTS=…). `BANC_DIST=…` pour juger un autre build (avant/après).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const OUT = process.env.SHOTS || path.join(__dirname, '..', '..', 'shots', 'manque-nomme');
fs.mkdirSync(OUT, { recursive: true });
let ko = 0, vu = 0;
const dit = (c, l, d) => { vu++; console.log(`  ${c ? '✅' : '❌'} ${l}${!c && d !== undefined ? ' — ' + JSON.stringify(d) : ''}`); if (!c) ko++; };

function incomplete() {
  const b = fabriquerDemo();
  const sold = b.rows.find((r) => /_orders_sold$/.test(r.id));
  // Les 3 ventes les plus récentes : prix pas lu (la forme de Vinted sans `price`).
  [...sold.data.payload.my_orders].sort((x, y) => String(y.date).localeCompare(String(x.date))).slice(0, 3).forEach((v) => { v.price = null; });
  b.accounts.push({ id: 1001, vinted_user_id: '3150000001', login: 'second_compte', domain: 'www.vinted.fr', updated_at: new Date().toISOString(), created_at: new Date(Date.now() - 300 * 86400000).toISOString(), anon_id: 'y', owner: null });
  return b;
}
const visibles = () => {
  const out = []; const w = document.createTreeWalker(document.querySelector('.vrm-main') || document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const el = n.parentElement; if (!el || el.closest('.n-lu-seul, [hidden], [aria-hidden="true"], script, style')) continue; const b = el.getBoundingClientRect(); if (!b.width || !b.height) continue; const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.opacity === '0') continue; out.push(n.textContent); }
  return out.join(' ');
};

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  for (const [W, sombre] of [[390, true], [390, false], [1512, true]]) {
    const nom = `${W} ${sombre ? 'sombre' : 'clair'}`;
    let o = null;
    try {
      o = await P.ouvrir(nav, { W, sombre, b: incomplete(), url: '/?tab=journee' });
      await P.pret(o.pg).catch(() => {});
      await o.pg.waitForFunction(() => { const h = document.querySelector('[data-v4-vendu]'); return h && h.getAttribute('data-v4-vendu') !== ''; }, null, { timeout: 30000 }).catch(() => {});
      await o.pg.waitForTimeout(1500);
      const r = await o.pg.evaluate((src) => {
        const visibles = new Function('return (' + src + ')()');
        const h = document.querySelector('[data-v4-vendu]');
        const sous = h && h.querySelector('.n-v4-sous');
        return { lab: h && h.querySelector('.n-v4-lab') ? h.querySelector('.n-v4-lab').textContent.trim() : null, vendu: h ? h.getAttribute('data-v4-vendu') : null,
          manque: h ? h.getAttribute('data-v4-manque') : null, sous: sous ? sous.textContent.trim() : null, page: visibles(),
          coupe: sous && sous.scrollWidth > sous.clientWidth + 1 ? { s: sous.scrollWidth, c: sous.clientWidth } : null };
      }, visibles.toString());
      dit(r.lab === 'Vendu cette semaine' && !!r.vendu, `B1 ${nom} : « Vendu cette semaine », la somme connue (${r.vendu} c)`, r);
      dit(!!r.manque && /sans montant|pas lu/.test(r.manque) && !!r.sous && r.sous.includes(r.manque), `B2 ${nom} : le manque est nommé dessous (« ${r.sous} »)`, { manque: r.manque, sous: r.sous });
      dit(!r.coupe, `B2 ${nom} : la ligne du manque tient en entier (pas de « … »)`, r.coupe);
      const signes = (r.page.match(/.{0,30}(≥|pas tout lu).{0,30}/g) || []);
      dit(!signes.length, `B3 ${nom} : aucun « ≥ » ni « pas tout lu » visible sur Aujourd'hui`, signes.slice(0, 4));
      await o.pg.screenshot({ path: path.join(OUT, `journee-${W}-${sombre ? 'sombre' : 'clair'}.png`) });
      // B4 · Argent
      await o.pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: 'compta' })));
      await o.pg.waitForSelector('[data-arg-repartition], [data-v2-prix-manquants]', { timeout: 30000 }).catch(() => {});
      await o.pg.waitForTimeout(2500);
      const b = await o.pg.evaluate(() => { const x = document.querySelector('[data-arg-repartition] [data-v2-prix-manquants]'); return x ? { t: x.textContent.trim(), n: x.getAttribute('data-v2-prix-manquants') } : null; });
      if (b) dit(!/au moins|≥/.test(b.t), `B4 ${nom} : Bénéfice avec ${b.n} prix manquants, sans « au moins » (« ${b.t} »)`, b);
      else console.log(`  · B4 ${nom} : pas de rangée Bénéfice à prix manquants sur cette base (non jugé)`);
      await o.pg.screenshot({ path: path.join(OUT, `argent-${W}-${sombre ? 'sombre' : 'clair'}.png`) });
    } catch (e) { dit(false, `${nom} : le banc a tourné`, String(e.message).slice(0, 160)); }
    finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  await nav.close(); P.srv.close();
  console.log(`\n${ko ? '❌' : '✅'} manque-nomme : ${vu - ko} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
