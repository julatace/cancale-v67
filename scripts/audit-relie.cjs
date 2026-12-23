#!/usr/bin/env node
// ── scripts/audit-relie.cjs — « Seulement sur <site> / Sur les deux » (23 déc., navigation « comme Boursorama ») ─────────────────────
// Exécute src/navigation/relie.js : R1 « seulement sur Vinted » = en ligne sur Vinted et sur aucun autre site prouvé ; R2 « sur les
// deux » = Vinted ET un autre ; R3 un article sans `sites` lisible n'est dans AUCUN choix (« pas su » ≠ « seul ») ; R4 les nombres
// disent leurs listes ; R5 aucun choix ⇒ la liste entière. `--prouve` : chaque règle réaffaiblie doit rougir.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const SRC = path.join(__dirname, '..', 'src', 'navigation', 'relie.js');
const A = [
  { cle: 'a', sites: ['vinted'] }, { cle: 'b', sites: ['vinted', 'ebay'] }, { cle: 'c', sites: ['ebay'] },
  { cle: 'd' }, { cle: 'e', sites: ['vinted', 'leboncoin'] }, { cle: 'f', sites: null },
];
async function juger(f) {
  const R = await import('file://' + f + '?t=' + Date.now() + Math.random());
  const r = []; const dit = (c, m, d) => r.push({ c: !!c, m, d });
  const cles = (l) => l.map((x) => x.cle).join(',');
  dit(cles(R.filtrerRelie(A, 'seul', 'vinted', ['ebay'])) === 'a,e', 'R1 seulement sur Vinted (eBay prouvé) : a, e', cles(R.filtrerRelie(A, 'seul', 'vinted', ['ebay'])));
  dit(cles(R.filtrerRelie(A, 'deux', 'vinted', ['ebay'])) === 'b', 'R2 sur les deux : b', cles(R.filtrerRelie(A, 'deux', 'vinted', ['ebay'])));
  dit(!R.filtrerRelie(A, 'seul', 'vinted', ['ebay']).some((x) => x.cle === 'd' || x.cle === 'f'), 'R3 « pas su » n’est jamais « seul »');
  const n = R.comptesRelie(A, 'vinted', ['ebay']);
  dit(n.seul === 2 && n.deux === 1, 'R4 les nombres disent leurs listes', n);
  dit(R.filtrerRelie(A, '', 'vinted', ['ebay']).length === A.length, 'R5 aucun choix : la liste entière');
  return r;
}
const MUT = [
  ['R1 « seul » ignore les autres sites', "return choix === 'seul' ? !ailleurs", "return choix === 'seul' ? true"],
  ['R3 « pas su » compté seul', "const s = sitesDe(a); if (!s || !s.includes(site)) return false;", "const s = sitesDe(a) || [site]; if (!s.includes(site)) return false;"],
  ['R2 « deux » = n’importe quoi', ": choix === 'deux' ? ailleurs", ": choix === 'deux' ? true"],
];
(async () => {
  const r = await juger(SRC); let ko = 0;
  for (const x of r) { console.log((x.c ? '✅ ' : '❌ ') + x.m + (x.c ? '' : ' — ' + JSON.stringify(x.d))); if (!x.c) ko++; }
  if (process.argv.includes('--prouve')) {
    const src = fs.readFileSync(SRC, 'utf8');
    for (const [nom, a, b] of MUT) {
      if (!src.includes(a)) { console.log('❌ mutation « ' + nom + ' » : texte introuvable'); ko++; continue; }
      const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'audit-relie-')), 'relie.js'); fs.writeFileSync(f, src.replace(a, b));
      const rouge = (await juger(f)).some((x) => !x.c);
      console.log((rouge ? '✅' : '❌') + ' mutation « ' + nom + ' » ⇒ ' + (rouge ? 'rouge' : 'RESTÉE VERTE')); if (!rouge) ko++;
    }
  }
  console.log(ko ? `❌ audit-relie : ${ko} rouge(s)` : '✅ audit-relie : vert'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
