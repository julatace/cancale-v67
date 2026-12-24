#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'ORDRE DES COMPTES DANS MESSAGES (21 déc., lot messages-favoris-21dec)
//  CLAUDE.md §3 « Messages, comptes » (Julien, 12 nov.) : comptes SÉPARÉS — le compte de l'ONGLET d'abord, puis chaque autre
//  compte ; du plus récent au plus ancien DANS chaque groupe ; jamais mélangés.
//   A. la règle pure `ordreGroupesMessages` / `trierFilsGroupe` (src/messages/ordreMessages.js) sur des cas inventés ;
//   B. la liste (src/ecrans/FilsTous.jsx) REND cette règle (et ne retrie pas les groupes derrière elle).
//  --mutation : chaque règle retirée tour à tour ⇒ le contrôle qui la tient passe au ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const { chargerModule } = require('./_module-mute.cjs');
const RACINE = path.join(__dirname, '..');
const FICHIER = path.join(RACINE, 'src/messages/ordreMessages.js');
const MUTATION = process.argv.includes('--mutation');

async function verifier(M, fils) {
  const res = []; const dit = (ok, quoi, d) => res.push({ ok: !!ok, quoi, d });
  const h = (n) => 1_700_000_000_000 + n * 3600e3;
  const g = (cle, onglet, ats) => ({ cle, onglet, fils: M.trierFilsGroupe(ats.map((at, i) => ({ at, id: cle + i }))) });
  // A1 : l'onglet d'abord, même s'il est le moins récent
  let L = M.ordreGroupesMessages([g('b', false, [h(9)]), g('onglet', true, [h(1)]), g('c', false, [h(5)])]);
  dit(L[0].cle === 'onglet', 'A1 le compte de l\'onglet passe d\'abord, même moins récent', L.map((x) => x.cle).join(','));
  // A2 : une question en attente ne passe JAMAIS devant l'onglet
  L = M.ordreGroupesMessages([g('ebay', false, [h(2)]), g('onglet', true, [h(1)])], { at: (f) => f && f.at, attente: (x) => (x.cle === 'ebay' ? 1000 : null) });
  dit(L[0].cle === 'onglet' && L[1].cle === 'ebay', 'A2 une question à répondre reste derrière l\'onglet', L.map((x) => x.cle).join(','));
  // A3 : les autres comptes du plus récent au plus ancien
  L = M.ordreGroupesMessages([g('a', false, [h(1)]), g('b', false, [h(9)]), g('c', false, [h(5)])]);
  dit(L.map((x) => x.cle).join(',') === 'b,c,a', 'A3 les autres comptes : du plus récent au plus ancien', L.map((x) => x.cle).join(','));
  // A4 : dans un groupe, du plus récent au plus ancien ; inconnu en dernier
  const F = M.trierFilsGroupe([{ at: h(1), id: 'x' }, { at: null, id: 'inconnu' }, { at: h(7), id: 'y' }, { at: h(3), id: 'z' }]);
  dit(F.map((x) => x.id).join(',') === 'y,z,x,inconnu', 'A4 dans un groupe : du plus récent au plus ancien, l\'heure inconnue en dernier', F.map((x) => x.id).join(','));
  // A5 : jamais mélangés : chaque fil reste dans son groupe, aucun perdu
  const G = [g('onglet', true, [h(1), h(8)]), g('b', false, [h(9), h(2)])];
  L = M.ordreGroupesMessages(G);
  const n = L.reduce((s, x) => s + x.fils.length, 0);
  dit(n === 4 && L.every((x) => x.fils.every((f) => f.id.startsWith(x.cle))), 'A5 comptes séparés : chaque conversation reste dans son compte', String(n));
  dit(L[0].fils[0].at === h(8), 'A6 le groupe de l\'onglet commence par sa conversation la plus récente', String(L[0].fils[0].at));
  // B : FilsTous rend la règle
  const src = fils.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  dit(/import\s*\{\s*ordreGroupesMessages\s*\}\s*from\s*'\.\.\/messages\/ordreMessages\.js'/.test(fils) && /return\s+ordreGroupesMessages\(/.test(src), 'B1 la liste (FilsTous) rend ordreGroupesMessages', '');
  // C : UN signal par rangée (22 déc., nouveau-fin — remplace la règle du 21 déc.) : le seul point est « Nouveau » ; non lu = le gras
  const css = fs.readFileSync(path.join(RACINE, 'src/messages/messages-21dec.css'), 'utf8');
  dit(/<MarqueNouveau genre="messages" id=\{f\.cle\} t=\{f\.at\}\/>/.test(src) && !/data-fil-nl|vrm-kr-nl/.test(src) && !/vrm-nouveau-sans-diode/.test(css), 'C1 un seul point par rangée : « Nouveau » ; « non lu » n’est plus un point (le gras)', '');
  return res;
}

(async () => {
  const fils = fs.readFileSync(path.join(RACINE, 'src/ecrans/FilsTous.jsx'), 'utf8');
  const res = await verifier(await chargerModule(FICHIER), fils);
  let rouges = 0;
  for (const r of res) { console.log(`${r.ok ? '✅' : '❌'} ${r.quoi}${r.ok ? '' : '  → ' + r.d}`); if (!r.ok) rouges++; }
  if (MUTATION) {
    const muts = [
      ['onglet d\'abord retiré', [['return [...onglet, ...avec, ...sans];', 'return [...avec, ...onglet, ...sans];']], /A2/],
      ['onglet traité comme les autres', [["L.filter((g) => g.onglet === true)", "L.filter((g) => false)"], ["L.filter((g) => g.onglet !== true)", "L.filter((g) => true)"]], /A1/],
      ['récence inversée', [['(recent(b) - recent(a))', '(recent(a) - recent(b))']], /A3/],
      ['fils non triés', [['.sort((a, b) => (b.t - a.t) || (a.i - b.i))', '']], /A4/],
    ];
    for (const [nom, m, attendu] of muts) {
      const r = await verifier(await chargerModule(FICHIER, m), fils);
      const rouge = r.filter((x) => !x.ok && attendu.test(x.quoi));
      console.log(`${rouge.length ? '✅' : '❌'} mutation « ${nom} » ⇒ rouge (${rouge.map((x) => x.quoi.split(' ')[0]).join(',') || 'aucun'})`);
      if (!rouge.length) rouges++;
    }
    const sans = fils.replace("return ordreGroupesMessages(", "return (");
    const r = await verifier(await chargerModule(FICHIER), sans);
    const ok = r.some((x) => !x.ok && /^B1/.test(x.quoi));
    console.log(`${ok ? '✅' : '❌'} mutation « FilsTous sans la règle » ⇒ rouge`); if (!ok) rouges++;
    const deux = fils.replace('<MarqueNouveau genre="messages" id={f.cle} t={f.at}/>', '<MarqueNouveau genre="messages" id={f.cle} t={f.at}/><i className="vrm-kr-nl" data-fil-nl=""/>');
    const r2 = await verifier(await chargerModule(FICHIER), deux);
    const ok2 = r2.some((x) => !x.ok && /^C1/.test(x.quoi));
    console.log(`${ok2 ? '✅' : '❌'} mutation « deux points sur une rangée non lue » ⇒ rouge`); if (!ok2) rouges++;
  }
  console.log(rouges ? `\n❌ audit-messages-comptes-ordre : ${rouges} rouge(s)` : '\n✅ audit-messages-comptes-ordre : tout est vert');
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
