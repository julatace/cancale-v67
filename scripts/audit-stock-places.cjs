// ════════════════════════════════════════════════════════════════════════════
//  AUDIT : LE STOCK « TOUT PERSONNALISABLE » — AUCUN N° CHANGÉ, AUCUN ARTICLE PERDU (4 déc., lot stock-simple)
//         node scripts/audit-stock-places.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// Exécute src/stockPlaces.js, src/caseCapacite.js et src/ouRanger.js (les vraies règles) sur des meubles inventés :
//   P1  un meuble d'hier (aucun champ neuf) : capacités, « Où ranger » et place en mots inchangés ;
//   P2  une case HORS SERVICE ou ABSORBÉE par une grande case ne tient rien : jamais proposée ;
//   P3  une case DIVISÉE en 3 tient 3 articles ; « 6 pulls sur un étage » : la capacité 6 se remplit avant la suivante ;
//   P4  réduire un meuble (moins de rangées, moins de cases, case mise hors service, capacité réduite, meuble supprimé) :
//       les articles délogés sont NOMMÉS, sortent de leur case seulement (→ « À ranger »), les autres suivent leur
//       rangée:colonne ; aucune clé créée ni renommée (après ⊆ avant), aucun article perdu (délogés ∪ restés = avant) ;
//   P5  plusieurs pièces : `piecesDe`, `ouEstNumero` dit la pièce, le meuble, la rangée, la case et le rang dans la case ;
//   P6  un portant : 1 à 3 barres (bornées), cintres réglables ; un carton en vrac : 1 place qui tient 20 ;
//   P7  bornes : capacité 1 à 20, division 2 ou 3 seulement, une grande case jamais sur la dernière colonne.
// `--prouve` : chaque règle réaffaiblie dans une copie ⇒ rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const FICHIERS = ['stockPlaces.js', 'caseCapacite.js', 'ouRanger.js', 'stockSortie.js', 'stockRegles.js', 'stockEtageres.js'];

async function charger(dir) {
  const u = (f) => pathToFileURL(path.join(dir, f)).href + '?t=' + Date.now() + Math.random();
  return { P: await import(u('stockPlaces.js')), C: await import(u('caseCapacite.js')), O: await import(u('ouRanger.js')) };
}

async function juger(dir, dire) {
  let ko = 0; const echecs = [];
  const dit = (c, m, d) => { if (!c) { ko++; echecs.push(m); } if (dire) console.log((c ? '  ✅ ' : '  ❌ ') + m + (d != null && !c ? ' — ' + JSON.stringify(d).slice(0, 220) : '')); };
  let P, C, O;
  try { ({ P, C, O } = await charger(dir)); } catch (e) { dit(false, 'les règles se chargent', String(e.message)); return { ko, echecs }; }
  // P1 — un meuble d'hier.
  const hier = { id: 'h', name: 'Étagère A', cols: 4, rows: 3 };
  const cap = []; for (let i = 0; i < 12; i++) cap.push(C.placesCase(hier, i));
  dit(cap.every((x) => x === 1), 'P1 meuble d’hier : chaque case tient 1', cap);
  const p1 = O.premiereCaseLibre({ meubles: [hier], slots: { a: { m: 'h', i: 0 } } });
  dit(p1 && p1.i === 1 && p1.rangee === 1 && p1.colonne === 2, 'P1 « Où ranger » d’hier : la case suivante', p1);
  dit(JSON.stringify(P.meubleRegle(hier, {})) === JSON.stringify(hier), 'P1 un réglage vide ne réécrit rien', P.meubleRegle(hier, {}));
  // P2 — hors service, grande case.
  const hs = P.avecHors(P.avecFusion({ id: 'x', name: 'X', cols: 3, rows: 1 }, 1), 0);
  dit(C.placesCase(hs, 0) === 0 && C.placesCase(hs, 2) === 0 && C.placesCase(hs, 1) === 1, 'P2 hors service et absorbée ne tiennent rien', [0, 1, 2].map((i) => C.placesCase(hs, i)));
  const p2 = O.casesProposees({ meubles: [hs], slots: {}, cles: ['a', 'b'] });
  dit(p2 && p2.a && p2.a.i === 1 && p2.b === null, 'P2 « Où ranger » ne propose jamais une case hors service ni absorbée', p2);
  // P3 — division, capacité.
  const div = P.avecDivision({ id: 'd', name: 'D', cols: 2, rows: 1 }, 0, 3);
  dit(C.placesCase(div, 0) === 3 && C.divisionsCase(div, 0) === 3, 'P3 une case divisée en 3 tient 3', C.placesCase(div, 0));
  const pulls = P.avecCapaciteTout({ id: 'p', name: 'Pulls', cols: 2, rows: 1 }, 6);
  const p3 = O.casesProposees({ meubles: [pulls], slots: {}, cles: ['1', '2', '3', '4', '5', '6', '7'] });
  dit(p3 && ['1', '2', '3', '4', '5', '6'].every((k) => p3[k] && p3[k].i === 0) && p3['7'] && p3['7'].i === 1, 'P3 « 6 pulls sur un étage » : 6 dans la 1re case, le 7e dans la suivante', p3);
  // P4 — réduire.
  const avant = { id: 'r', name: 'R', cols: 4, rows: 3, places: { '1:1': 3 } };
  const slots = { a: { m: 'r', i: 0 }, b: { m: 'r', i: 0 }, c: { m: 'r', i: 0 }, d: { m: 'r', i: 5 }, e: { m: 'r', i: 11 }, f: { m: 'r', i: 3 }, z: { m: 'autre', i: 0 } };
  const cas = [
    ['moins de rangées', P.meubleRegle(avant, { rows: 2 }), ['e']],
    ['moins de cases par rangée', P.meubleRegle(avant, { cols: 3 }), ['e', 'f']],
    ['case mise hors service', P.avecHors(avant, 5), ['d']],
    ['capacité réduite à 2', P.avecCapacite(avant, 0, 2), ['c']],
    ['meuble supprimé', null, ['a', 'b', 'c', 'd', 'e', 'f']],
  ];
  for (const [nom, apres, attendus] of cas) {
    const r = P.appliquerReglage({ avant, apres, slots });
    const deloges = r.deloges.map((x) => x.cle).sort();
    const restes = Object.keys(r.slots).sort();
    const tous = [...new Set([...restes, ...deloges])].sort();
    dit(JSON.stringify(deloges) === JSON.stringify(attendus.slice().sort()), `P4 ${nom} : les délogés sont nommés (${attendus.join(', ')})`, deloges);
    dit(JSON.stringify(tous) === JSON.stringify(Object.keys(slots).sort()) && restes.every((k) => Object.prototype.hasOwnProperty.call(slots, k)), `P4 ${nom} : aucun article perdu, aucune clé créée ni renommée`, { restes, deloges });
    dit(deloges.every((k) => !Object.prototype.hasOwnProperty.call(r.slots, k)), `P4 ${nom} : un délogé n’a plus de case (il revient dans « À ranger »)`, deloges.filter((k) => r.slots[k]));
    dit(r.slots.z && r.slots.z.m === 'autre' && r.slots.z.i === 0, `P4 ${nom} : un autre meuble ne bouge pas`, r.slots.z);
  }
  const rc = P.appliquerReglage({ avant, apres: P.meubleRegle(avant, { cols: 3 }), slots });
  dit(rc.slots.d && rc.slots.d.i === 4, 'P4 moins de cases par rangée : la paire suit SA rangée:colonne (2:2)', rc.slots.d);
  // P5 — pièces, où est le N°.
  const ms = [{ id: 'g', name: 'Étagère A', cols: 4, rows: 3, piece: 'Garage' }, { id: 'c', name: 'Portant', type: 'portant', cols: 8, rows: 2, piece: 'Chambre' }, { id: 'h', name: 'Sans', cols: 1, rows: 1 }];
  dit(JSON.stringify(P.piecesDe(ms)) === JSON.stringify(['', 'Garage', 'Chambre']), 'P5 les pièces, la pièce sans nom en premier', P.piecesDe(ms));
  const ou = P.ouEstNumero('12', { meubles: ms, slots: { '11': { m: 'g', i: 7 }, '12': { m: 'g', i: 7 } } });
  dit(ou && ou.place.piece === 'Garage' && ou.place.meuble === 'Étagère A' && ou.place.r === 2 && ou.place.c === 4 && ou.rang === 1, 'P5 « Où est le N° 12 » : Garage · Étagère A · 2e rangée, 4e case, le 2e de la case', ou);
  const ouP = P.ouEstNumero('9', { meubles: ms, slots: { '9': { m: 'c', i: 10 } } });
  dit(ouP && ouP.place.piece === 'Chambre' && ouP.place.ligne === 'barre' && ouP.place.r === 2 && ouP.place.c === 3, 'P5 sur un portant : la barre et le cintre', ouP);
  dit(P.ouEstNumero('404', { meubles: ms, slots: {} }) === null, 'P5 un N° pas rangé : null (jamais deviné)');
  // P6 — portant, carton.
  const port = P.meubleRegle(P.meubleNeuf({ id: 'p', type: 'portant' }), { rows: 5 });
  dit(port.rows === 3 && port.type === 'portant', 'P6 un portant : 3 barres au plus', port.rows);
  const carton = P.meubleNeuf({ id: 'k', type: 'carton' });
  dit(carton.cols === 1 && carton.rows === 1 && C.placesCase(carton, 0) === 20, 'P6 un carton en vrac : 1 place qui tient 20', C.placesCase(carton, 0));
  // P7 — bornes.
  dit(C.placesCase(P.avecCapacite({ id: 'b', cols: 1, rows: 1 }, 0, 99), 0) === 20 && C.placesCase(P.avecCapacite({ id: 'b', cols: 1, rows: 1 }, 0, 0), 0) === 1, 'P7 capacité bornée 1 à 20');
  dit(C.divisionsCase(P.avecDivision({ id: 'b', cols: 1, rows: 1 }, 0, 5), 0) === 1, 'P7 une division autre que 2 ou 3 est ignorée');
  dit(JSON.stringify(P.avecFusion({ id: 'b', cols: 2, rows: 1 }, 1).fusions || []) === '[]', 'P7 une grande case jamais sur la dernière colonne');
  return { ko, echecs };
}

(async () => {
  if (process.argv.includes('--prouve')) {
    const MUT = [
      ['caseCapacite.js', /if \(caseHors\(m, i\) \|\| caseAbsorbee\(m, i\)\) return 0;/, '', 'une case hors service tient encore'],
      ['caseCapacite.js', /  const d = divisionsCase\(m, i\);/, '  const d = 1;', 'la division ignorée'],
      ['stockPlaces.js', /    if \(r > r1 \|\| c > c1\) \{ ks\.forEach\(\(cle\) => out\.push\(\{ cle, i, raison: 'dehors' \}\)\); continue; \}\n/, '', 'une case sortie du meuble n’est pas délogée'],
      ['stockPlaces.js', /    ks\.slice\(n\)\.forEach\(\(cle\) => out\.push\(\{ cle, i, raison: 'trop' \}\)\);/, '', 'la capacité réduite ne déloge personne'],
      ['stockPlaces.js', /const j = Math\.floor\(i \/ c0\) \* c1 \+ \(i % c0\);/, 'const j = i;', 'les cases ne suivent pas leur rangée:colonne'],
      ['stockPlaces.js', /    if \(sortent\.has\(k\)\) \{ if \(out === slots\) out = \{ \.\.\.slots \}; delete out\[k\]; continue; \}/, '', 'un délogé garde une case qui n’existe plus'],
    ];
    let rouges = 0;
    for (const [f, re, rep, nom] of MUT) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stock-places-'));
      for (const x of FICHIERS) fs.copyFileSync(path.join(R, 'src', x), path.join(dir, x));
      fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
      const t = fs.readFileSync(path.join(dir, f), 'utf8');
      if (!re.test(t)) { console.log(`  ❌ mutation « ${nom} » : motif introuvable`); continue; }
      fs.writeFileSync(path.join(dir, f), t.replace(re, rep));
      const r = await juger(dir, false);
      console.log((r.ko ? '  ✅ ' : '  ❌ ') + `mutation « ${nom} » ⇒ ${r.ko ? 'rouge (' + r.echecs[0] + ')' : 'VERT'}`);
      if (r.ko) rouges++;
    }
    console.log(rouges === MUT.length ? `\n✅ audit-stock-places --prouve : ${rouges}/${MUT.length} mutations rouges` : '\n❌ audit-stock-places --prouve : une mutation reste verte');
    process.exit(rouges === MUT.length ? 0 : 1);
  }
  const r = await juger(path.join(R, 'src'), true);
  console.log(r.ko ? `\n❌ audit-stock-places : ${r.ko} rouge(s)` : '\n✅ audit-stock-places : tout personnalisable, aucun N° changé, aucun article perdu');
  process.exit(r.ko ? 1 : 0);
})();
