// Banc MAQUETTE « tableau de bord en tête d'un espace » (24 déc.) — monte outils/maq-espace/ecran.jsx (vrais composants, données
// inventées), 390 tactile et 1512, clair et sombre, vues Vinted et eBay. Captures dans SHOTS. Juge : rien ne déborde, cibles ≥ 44.
'use strict';
const path = require('path'), fs = require('fs');
const { lancer, dit, REGLES_PAGE } = require('./_harnais-lots.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'maq-espace');
fs.mkdirSync(SHOTS, { recursive: true });

async function parcours(pg, { W, th }) {
  const port = new URL(pg.url()).port;
  for (const vue of ['vinted', 'ebay']) {
    await pg.goto(`http://localhost:${port}/?vue=${vue}&theme=${th === 'sombre' ? 'dark' : 'light'}`, { waitUntil: 'load' });
    await pg.waitForTimeout(500);
    const r = await pg.evaluate(REGLES_PAGE, '.vrm-esp-tb-case');
    dit(!r.deborde, `espace-${vue} ${W} ${th} : rien ne déborde`, r);
    dit(!r.petites, `espace-${vue} ${W} ${th} : cases ≥ 44 px`, r.petites);
    dit(!r.nan, `espace-${vue} ${W} ${th} : aucun NaN/undefined`, r);
    await pg.screenshot({ path: path.join(SHOTS, `espace-${vue}-${W}-${th}.png`), fullPage: false });
  }
}
lancer({ lot: 'maq-espace', url: '/?vue=vinted', parcours }).then(() => console.log('captures : ' + SHOTS));
