#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// AUDIT « PLUSIEURS ARTICLES DANS UNE CASE » (1er déc. 2026, lot etagere-plusieurs) — EXÉCUTE les règles
// (src/caseCapacite.js, src/ouRanger.js, src/rangementArrivee.js, src/stockEtageres.js `tasserPiles`) sur des données
// INVENTÉES. Rien de réel, aucun réseau.
// Julien : « 3 pulls que tu mets sur le même niveau qu'une paire de chaussures, ça prend pas la même place mais ils sont
// rangés à côté ».
//   P1  une case qui tient 4 : la paire N°1 y est, le pull N°30 s'y pose À CÔTÉ — sans question (aucun conflit) ;
//   P2  une case d'hier (tient 1) occupée ⇒ « pleine » : on DEMANDE ; SON « la case tient 4 » n'écrit QUE la place du
//       meuble (le reste du meuble identique) ; chaque article garde SA clé de N° (aucun N° écrit, donné ni renommé) ;
//   P3  la paire + 3 pulls dans la même case : 4 clés sur la même place ; dans une pile, la case vidée dessous ⇒ les 4
//       descendent ENSEMBLE (même nouvelle place, mêmes N°) ;
//   P4  « Où ranger » : une case qui tient 4 avec 1 article est proposée aux 3 suivants, puis la case d'après ; un meuble
//       d'hier (sans `places`) se range EXACTEMENT comme avant (une case, un article) ;
//   P5  l'arrivée d'un achat : une case avec de la place est acceptée (deux lignes d'un lot dans la même case qui tient 2),
//       une case pleine refusée ;
//   P6  une place abîmée se lit 1 ; la place suit sa rangée:colonne quand le meuble change de colonnes ;
//   P7  dans l'écran (code lu, commentaires retirés) : la pose « à côté » ne pose AUCUNE question ; une case pleine
//       demande ; chaque article d'une case porte SON état de doublon (le rouge reste le doublon de N°, jamais la case).
// Lancer : node scripts/audit-etagere-plusieurs.cjs [--mutation=plein|propose|arrivee (chacune ⇒ au moins un rouge)]
// ─────────────────────────────────────────────────────────────────────────────
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';

// Une mutation travaille sur une COPIE des modules (jamais sur le dépôt).
let SRC = path.join(RACINE, 'src');
if (MUT) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'etp-')); const t = path.join(base, 'src'); fs.mkdirSync(t);
  fs.symlinkSync(path.join(RACINE, 'api'), path.join(base, 'api'));
  for (const f of fs.readdirSync(path.join(RACINE, 'src'), { withFileTypes: true })) {
    const de = path.join(RACINE, 'src', f.name), vers = path.join(t, f.name);
    if (f.isDirectory()) fs.symlinkSync(de, vers); else fs.copyFileSync(de, vers);
  }
  const mod = (f, a, b) => { const p = path.join(t, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) throw new Error('mutation introuvable : ' + a); fs.writeFileSync(p, s.replace(a, b)); };
  if (MUT === 'plein') mod('caseCapacite.js', "etat: !autres.length ? 'libre' : n <= places ? 'acote' : 'pleine'", "etat: !autres.length ? 'libre' : 'pleine'");
  if (MUT === 'propose') mod('ouRanger.js', 'if (pleine(i)) continue;', 'if (prise(i)) continue;');
  if (MUT === 'arrivee') mod('rangementArrivee.js', 'if (prises.pleine ? prises.pleine(m, i) : prise(i)) return false;', 'if (prise(i)) return false;');
  SRC = t;
}
const u = (f) => JSON.stringify(require('url').pathToFileURL(path.join(SRC, f)).href);

const code = `
  const C = await import(${u('caseCapacite.js')});
  const O = await import(${u('ouRanger.js')});
  const R = await import(${u('rangementArrivee.js')});
  const E = await import(${u('stockEtageres.js')});
  const r = {};
  // ── P1 : l'étagère du salon, 4 × 2 ; la case 0 (rangée 1, colonne 1) tient 4 articles ; la paire N°1 y est.
  const salon = { id: 'mS', name: 'Salon', cols: 4, rows: 2, couleur: 'sable', ordre: 0, places: { '1:1': 4 } };
  const slots1 = { '1': { m: 'mS', i: 0 }, '2': { m: 'mS', i: 1 } };
  const p1 = C.poseDansCase({ meubles: [salon], slots: slots1, cle: '30', mid: 'mS', i: 0 });
  r.p1 = p1.etat + ':' + p1.autres.join(',') + ':' + p1.places + ':' + p1.n;
  // ── P2 : une case d'hier (tient 1), occupée par N°2.
  const p2 = C.poseDansCase({ meubles: [salon], slots: slots1, cle: '31', mid: 'mS', i: 1 });
  r.p2 = p2.etat + ':' + p2.autres.join(',');
  const ms2 = C.avecPlaces([salon], 'mS', 1, 4);
  const m2 = ms2 && ms2[0];
  r.p2Places = m2 ? JSON.stringify(m2.places) : null;
  r.p2Reste = m2 ? JSON.stringify({ ...m2, places: null }) === JSON.stringify({ ...salon, places: null }) : false;
  r.p2Apres = ms2 ? C.poseDansCase({ meubles: ms2, slots: slots1, cle: '31', mid: 'mS', i: 1 }).etat : null;
  // ── P3 : la paire + 3 pulls, chacun SON N°.
  const s3 = { ...slots1, '30': { m: 'mS', i: 0 }, '31': { m: 'mS', i: 0 }, '32': { m: 'mS', i: 0 } };
  const occ = C.occupantsParCase(s3).get('mS:0') || [];
  r.p3 = occ.join(',');
  r.p3Pleine = C.poseDansCase({ meubles: [salon], slots: s3, cle: '33', mid: 'mS', i: 0 }).etat;
  // La pile : colonne 1 en pile, 2 rangées ; les 4 articles en haut (i=0), le dessous (i=4) vidé ⇒ tous descendent à i=4.
  const pile = { id: 'mP', name: 'Pile', cols: 1, rows: 2, gravite: true, places: { '1:1': 4, '2:1': 4 } };
  const s3p = { 'A1': { m: 'mP', i: 0 }, 'A2': { m: 'mP', i: 0 }, 'A3': { m: 'mP', i: 0 }, 'A4': { m: 'mP', i: 0 } };
  const t = E.tasserPiles(s3p, [pile]);
  r.p3Pile = Object.keys(t.slots).sort().map((k) => k + '@' + t.slots[k].i).join(',');
  // ── P4 : « Où ranger ».
  const s4 = { '1': { m: 'mS', i: 0 } };
  const pr = O.casesProposees({ meubles: [salon], slots: s4, cles: ['40', '41', '42', '43'] });
  r.p4 = pr ? ['40', '41', '42', '43'].map((k) => pr[k] ? pr[k].i : 'x').join(',') : null;
  const hier = { id: 'mH', name: 'Hier', cols: 3, rows: 1 };
  const pr2 = O.casesProposees({ meubles: [hier], slots: { '7': { m: 'mH', i: 0 } }, cles: ['50', '51', '52'] });
  r.p4Hier = pr2 ? ['50', '51', '52'].map((k) => pr2[k] ? pr2[k].i : 'x').join(',') : null;
  const prem = O.premiereCaseLibre({ meubles: [salon], slots: s3 });
  r.p4Pleine = prem ? prem.i : null;
  // ── P5 : l'arrivée d'un achat.
  const deux = { id: 'mD', name: 'Bac', cols: 2, rows: 1, places: { '1:1': 2 } };
  r.p5Ok = !!R.caseChoisie({ meubles: [deux], slots: { '9': { m: 'mD', i: 0 } }, m: 'mD', i: 0 });
  r.p5Ko = !!R.caseChoisie({ meubles: [deux], slots: { '9': { m: 'mD', i: 0 }, '10': { m: 'mD', i: 0 } }, m: 'mD', i: 0 });
  const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase(); if (/^\\d+$/.test(s)) s = String(parseInt(s, 10)); return s; };
  const ops = R.opsRanger({ lignes: [{ numero: '60', titre: 'Pull gris', case: { meubleId: 'mD', i: 0 } }, { numero: '61', titre: 'Pull gris', case: { meubleId: 'mD', i: 0 } }],
    achat: { tx: 't1' }, fiches: {}, slots: {}, couts: {}, meubles: [deux], pris: new Set(), cleNum, ids: ['a', 'b'], maintenant: '2026-12-01T10:00:00Z' });
  r.p5Lot = ops.ok ? ops.ops.filter((o) => o.k === 'vrm_slots').map((o) => o.id + '@' + o.apres.i).join(',') : 'refus:' + ops.raison;
  // ── P6 : robustesse.
  r.p6 = [C.placesCase({ id: 'x', cols: 2, rows: 1, places: { '1:1': 'abc' } }, 0), C.placesCase({ id: 'x', cols: 2, rows: 1, places: null }, 0), C.placesCase({ id: 'x', cols: 2, rows: 1, places: { '1:1': 999 } }, 0)].join(',');
  r.p6Cols = C.placesCase({ ...salon, cols: 6 }, 0) + ',' + C.placesCase({ ...salon, cols: 6 }, 1);
  console.log(JSON.stringify(r));`;

let r = null;
try { r = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim().split('\n').pop()); } catch (e) { r = { erreur: String(e.message || e).slice(0, 400) }; }
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c ? '' : ' — ' + JSON.stringify(d))); };
dit(r.p1 === 'acote:1:4:2', 'P1 case qui tient 4, la paire N°1 dedans : le pull N°30 se pose À CÔTÉ, sans question', r);
dit(r.p2 === 'pleine:2' && r.p2Places === '{"1:1":4,"1:2":4}' && r.p2Reste === true && r.p2Apres === 'acote', 'P2 case d\'hier occupée ⇒ on demande ; « la case tient 4 » n\'écrit QUE la place', r);
dit(r.p3 === '1,30,31,32' && r.p3Pleine === 'pleine' && r.p3Pile === 'A1@1,A2@1,A3@1,A4@1', 'P3 la paire + 3 pulls : 4 N° sur une place ; la pile les descend ENSEMBLE', r);
dit(r.p4 === '0,0,0,1' && r.p4Hier === '1,2,x' && r.p4Pleine === 2, 'P4 « Où ranger » remplit la case qui tient 4, puis la suivante ; un meuble d\'hier inchangé', r);
dit(r.p5Ok === true && r.p5Ko === false && r.p5Lot === '60@0,61@0', 'P5 arrivée : case avec de la place acceptée (2 lignes d\'un lot), case pleine refusée', r);
dit(r.p6 === '1,1,20' && r.p6Cols === '4,1', 'P6 place abîmée ⇒ 1, bornée à 20 (PLACES_MAX, 4 déc. : « 1 à 20 ») ; elle suit sa rangée:colonne', r);
// P7 : lu dans le code (commentaires retirés).
const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const stock = sansCom(fs.readFileSync(path.join(RACINE, 'src', 'ecrans', 'Stock.jsx'), 'utf8'));
const iA = stock.indexOf("if (pc.etat === 'acote') {"), iP = stock.indexOf("} else if (pc.etat === 'pleine') {", iA);
const brancheACote = iA >= 0 && iP > iA ? stock.slice(iA, iP) : null;
const branchePleine = iP >= 0 ? stock.slice(iP, stock.indexOf('u[cle] = { m: mid, i };', iP)) : '';
dit(brancheACote != null && !/askChoix|askConfirm|delete u\[/.test(brancheACote) && /poseDansCase\(\{ meubles, slots: u, cle, mid, i \}\)/.test(stock), 'P7 à côté : aucune question, personne n\'est sorti de la case', { brancheACote });
dit(/askChoix\(/.test(branchePleine) && /choixPlaces\(pc\.n\)/.test(branchePleine) && /if \(choix == null\) \{[^\n]*return false; \}/.test(branchePleine), 'P7 case pleine : on demande ; « Annuler » ne change rien', null);
// (1er janv., v20-stock, 8785c22e) Le Stock juge ses doublons lui-même, par IDENTIFIANTS (`doublonsLus`, conflitsDeNumeros) : ce
// seul ajout est permis ; un `add` venu d'une case partagée reste rouge.
dit(/const articles = \[[^\n]*\]\.map\(decrire\)/.test(stock) && /double: doublonsStock\.has\(k\)/.test(stock) && (stock.match(/doublonsStock\.add/g) || []).length === 1 && /for \(const k of doublonsLus\.cles\) if \(k\) doublonsStock\.add\(k\);/.test(stock), 'P7 chaque article d\'une case a SON doublon de N° ; la case partagée n\'en crée aucun', null);
console.log(ko ? `\n${ko} rouge(s)${MUT ? ' (mutation ' + MUT + ')' : ''}` : '\naudit-etagere-plusieurs : tout est vert');
process.exit(ko ? 1 : 0);
