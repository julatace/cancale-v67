// À retirer compact : rend A/B/C (+ glisse, + feuille) et CONTRÔLE : aucun code coupé ; chaque colis ≤ 140 px ;
// combien de colis ENTIERS au-dessus de la barre d'onglets (sans défiler). MUT=sans-ajuste ⇒ doit rougir.
const { chromium } = require(require('path').join(__dirname, '../../../node_modules/playwright'));
const D = process.argv[2] || __dirname, MUT = process.env.MUT || '';
const VUES = [['B2', ''], ['B2', 'ouvert'], ['B2', 'feuille'], ['A', ''], ['A', 'glisse'], ['A', 'feuille'], ['B', ''], ['B', 'feuille'], ['C', ''], ['C', 'feuille']];
(async () => { const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] }); let rouge = 0;
  for (const [v, e] of VUES) { const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await p.goto(`file://${D}/compact.html?v=${v}&e=${e}${MUT ? '&mut=' + MUT : ''}`); await p.waitForTimeout(700);
    const r = await p.evaluate(() => { const out = []; const barre = document.querySelector('.barre-onglets').getBoundingClientRect().top;
      document.querySelectorAll('.code').forEach((el) => { const box = el.closest('.ligne,.bande,.tuile,.b2,.feuille'); const a = el.getBoundingClientRect(), c = box.getBoundingClientRect();
        if (el.scrollWidth > el.clientWidth + 1) out.push('code coupé ' + el.textContent); if (a.right > c.right + .5) out.push('code hors carte ' + el.textContent); });
      const items = [...document.querySelectorAll('.ligne,.bande,.tuile,.b2')]; items.forEach((x) => { if (x.getBoundingClientRect().height > 140) out.push('trop haut ' + Math.round(x.getBoundingClientRect().height)); });
      const visibles = items.filter((x) => x.getBoundingClientRect().bottom <= barre).length; return { out, visibles, n: items.length }; });
    if (r.out.length) { rouge++; console.log('ROUGE', v, e, r.out.join(' | ')); } else console.log('vert', v, e || '-', `${r.visibles}/${r.n} colis entiers visibles`);
    if (!MUT && process.env.CAPTURES) await p.screenshot({ path: `${process.env.CAPTURES}/compact-${v}${e ? '-' + e : ''}.png` }); await p.close(); }
  await b.close(); process.exit(rouge ? 1 : 0); })();
