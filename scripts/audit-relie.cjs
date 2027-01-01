#!/usr/bin/env node
// ── scripts/audit-relie.cjs — « Seulement sur <site> / Sur les deux » (23 déc., navigation « comme Boursorama ») ─────────────────────
// Exécute src/navigation/relie.js : R1 « seulement sur Vinted » = en ligne sur Vinted et sur aucun autre site prouvé ; R2 « sur les
// deux » = Vinted ET un autre ; R3 un article sans `sites` lisible n'est dans AUCUN choix (« pas su » ≠ « seul ») ; R4 les nombres
// disent leurs listes ; R5 aucun choix ⇒ la liste entière ; R6–R7 le « + » d'un espace prépare l'article pour CE site. `--prouve` : chaque règle réaffaiblie doit rougir.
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
  // (29 déc., coutures) Dans l'espace Vinted, l'écran restreint les annonces de l'article à Vinted (`sites` = ['vinted']) et garde ses
  // sites VRAIS dans `sitesTous` (src/ecrans/AnnoncesEgalite.jsx `modeleSC`) : « Aussi sur eBay » se juge sur eux — il valait toujours 0.
  const restreint = { cle: 'r', sites: ['vinted'], sitesTous: ['vinted', 'ebay'] };
  dit(R.estRelie(restreint, 'deux', 'vinted', ['ebay']) && !R.estRelie(restreint, 'seul', 'vinted', ['ebay']), 'R5b un article restreint à Vinted mais AUSSI sur eBay est « sur les deux »', restreint);
  return r;
}
// R6–R7 · le « + » d'un espace : l'article préparé pour CE site (src/atelier/publier.js, choixDansEspace).
const PUB = path.join(__dirname, '..', 'src', 'atelier', 'publier.js');
async function jugerPub(f) {
  const P = await import('file://' + f + '?t=' + Date.now() + Math.random());
  const r = []; const dit = (c, m, d) => r.push({ c: !!c, m, d });
  const lignes = [{ site: 'vinted', uid: '1' }, { site: 'ebay', uid: 'e1' }, { site: 'ebay', uid: 'e2' }];
  const a = P.choixDansEspace({ vinted: '1', ebay: 'e2' }, 'ebay', lignes);
  dit(JSON.stringify(a) === JSON.stringify({ ebay: 'e2' }), 'R6 dans l’espace eBay : eBay seul, SON compte gardé', a);
  const b = P.choixDansEspace({ vinted: '1' }, 'ebay', lignes, (s, u) => u !== 'e1');
  dit(JSON.stringify(b) === JSON.stringify({ ebay: 'e2' }), 'R7 eBay pas coché d’office : le premier compte qui PEUT publier', b);
  const c = P.choixDansEspace({ vinted: '1' }, 'ebay', lignes, (s) => s !== 'ebay');
  dit(JSON.stringify(c) === JSON.stringify({ vinted: '1' }), 'R7 aucun compte eBay qui peut : le choix d’office tel quel', c);
  dit(JSON.stringify(P.choixDansEspace({ vinted: '1', ebay: 'e1' }, '', lignes)) === JSON.stringify({ vinted: '1', ebay: 'e1' }), 'R7 hors espace : rien ne change');
  return r;
}
const MUT_PUB = [
  ['R6 le site de l’espace ajouté aux autres', "if (c[site] && peut(site, c[site])) return { [site]: c[site] };", "if (c[site] && peut(site, c[site])) return { ...c, [site]: c[site] };"],
  ['R7 un compte qui ne peut pas', "const l = (lignes || []).find((x) => x.site === site && peut(site, x.uid));", "const l = (lignes || []).find((x) => x.site === site);"],
];
const MUT = [
  ['R1 « seul » ignore les autres sites', "return choix === 'seul' ? !ailleurs", "return choix === 'seul' ? true"],
  ['R3 « pas su » compté seul', "const s = sitesDe(a); if (!s || !s.includes(site)) return false;", "const s = sitesDe(a) || [site]; if (!s.includes(site)) return false;"],
  ['R2 « deux » = n’importe quoi', ": choix === 'deux' ? ailleurs", ": choix === 'deux' ? true"],
];
(async () => {
  const r = [...await juger(SRC), ...await jugerPub(PUB)]; let ko = 0;
  for (const x of r) { console.log((x.c ? '✅ ' : '❌ ') + x.m + (x.c ? '' : ' — ' + JSON.stringify(x.d))); if (!x.c) ko++; }
  if (process.argv.includes('--prouve')) {
    const src = fs.readFileSync(SRC, 'utf8');
    for (const [nom, a, b] of MUT) {
      if (!src.includes(a)) { console.log('❌ mutation « ' + nom + ' » : texte introuvable'); ko++; continue; }
      const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'audit-relie-')), 'relie.js'); fs.writeFileSync(f, src.replace(a, b));
      const rouge = (await juger(f)).some((x) => !x.c);
      console.log((rouge ? '✅' : '❌') + ' mutation « ' + nom + ' » ⇒ ' + (rouge ? 'rouge' : 'RESTÉE VERTE')); if (!rouge) ko++;
    }
    const srcP = fs.readFileSync(PUB, 'utf8');
    for (const [nom, a, b] of MUT_PUB) {
      if (!srcP.includes(a)) { console.log('❌ mutation « ' + nom + ' » : texte introuvable'); ko++; continue; }
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-relie-p-'));
      // publier.js importe ses voisins : la copie mutée est posée À CÔTÉ de l'original (même dossier), puis retirée
      const f = path.join(path.dirname(PUB), '.mut-' + path.basename(d) + '.js'); fs.writeFileSync(f, srcP.replace(a, b));
      let rouge; try { rouge = (await jugerPub(f)).some((x) => !x.c); } finally { fs.unlinkSync(f); }
      console.log((rouge ? '✅' : '❌') + ' mutation « ' + nom + ' » ⇒ ' + (rouge ? 'rouge' : 'RESTÉE VERTE')); if (!rouge) ko++;
    }
  }
  console.log(ko ? `❌ audit-relie : ${ko} rouge(s)` : '✅ audit-relie : vert'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
