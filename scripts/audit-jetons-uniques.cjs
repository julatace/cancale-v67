#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT — UN SEUL SYSTÈME DE JETONS (19 déc., audit design phase 0.3, docs/audits/2026-12-19-audit-design.md §3.1 et §4)
//  Cinq générations de style empilées : 174 ombres, ~25 rayons, 25 tailles de texte, 10 courbes dont 4 à rebond dans src/natif/.
//  Ce garde fait que ces nombres NE PEUVENT QUE BAISSER : il mesure, dans src/natif/**/*.css,
//    J1 aucune courbe à REBOND (une cubic-bezier dont un y dépasse 1) — le contrat dit « aucun rebond » ;
//    J2 le nombre de RAYONS distincts (border-radius, px et %) ≤ la mesure de départ ;
//    J3 le nombre d'OMBRES distinctes (box-shadow) ≤ la mesure de départ ;
//    J4 le nombre de TAILLES de texte distinctes (font-size et le raccourci font, en px) ≤ la mesure de départ ;
//    J5 le nombre de COURBES distinctes ≤ la mesure de départ ;
//    J6 le nombre de `!important` (MESURÉ seulement, pas bloquant tant que la phase 1 n'a pas vidé les couches) ;
//    J7 les jetons du système (§4) existent dans src/natif/jetons.css.
//  Une nouvelle valeur passe si elle est déjà dans la liste (jetons, ou valeur déjà présente) ; sinon, utiliser le jeton.
//  Quand un nombre baisse, `--mesurer` réécrit la mesure de départ (elle ne remonte jamais : --mesurer refuse une hausse).
//  `--mutation` : ajoute en mémoire un rebond, un rayon neuf, une ombre neuve, une taille neuve ⇒ chacun doit être ROUGE.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..'), DOSSIER = path.join(RACINE, 'src', 'natif');
const BASE = path.join(__dirname, 'audit-jetons-uniques.base.json');

function fichiers(d) { const out = []; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) out.push(...fichiers(p)); else if (e.name.endsWith('.css')) out.push(p); } return out.sort(); }
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const norm = (v) => v.replace(/!important/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

function mesurer(textes) {
  const rayons = new Set(), ombres = new Set(), tailles = new Set(), courbes = new Set(), rebonds = []; let imp = 0;
  for (const [f, brut] of textes) {
    const s = sansCommentaires(brut);
    imp += (s.match(/!important/g) || []).length;
    for (const m of s.matchAll(/border(?:-(?:top|bottom)-(?:left|right))?-radius\s*:\s*([^;}]+)/g)) for (const v of m[1].replace(/!important/g, '').match(/-?[\d.]+(?:px|%)/g) || []) rayons.add(v);
    for (const m of s.matchAll(/box-shadow\s*:\s*([^;}]+)/g)) { const v = norm(m[1]); if (v && v !== 'none' && !/^var\([^,]+\)$/.test(v) && v !== 'inherit') ombres.add(v); }
    for (const m of s.matchAll(/font-size\s*:\s*([\d.]+)px/g)) tailles.add(m[1]);
    for (const m of s.matchAll(/(?:^|[;{\s])font\s*:\s*[^;}]*?\b([\d.]+)px\s*(?:\/|\s)/g)) tailles.add(m[1]);
    for (const m of s.matchAll(/cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/g)) {
      const k = [m[1], m[2], m[3], m[4]].map(Number).join(','); courbes.add(k);
      if (Number(m[2]) > 1 || Number(m[4]) > 1) rebonds.push(path.relative(RACINE, f) + ' : ' + m[0]);
    }
  }
  return { rayons: rayons.size, ombres: ombres.size, tailles: tailles.size, courbes: courbes.size, important: imp, rebonds };
}

const JETONS = ['--n-surface-1', '--n-surface-2', '--n-surface-3', '--n-degrade-carte', '--n-degrade-heros', '--n-ombre-carte', '--n-ombre-flottant', '--n-ombre-feuille',
  '--n-r-xs', '--n-r-s', '--n-r-m', '--n-r-l', '--n-r-xl', '--n-r-feuille', '--n-t-heros', '--n-t-titre', '--n-t-valeur', '--n-t-section', '--n-t-rangee', '--n-t-corps', '--n-t-label', '--n-t-meta',
  '--n-courbe', '--n-sortie', '--n-d-appui', '--n-d-etat', '--n-d-entree', '--n-d-feuille', '--n-d-chiffre'];

let rouges = 0, verts = 0;
const dit = (ok, quoi, detail) => { if (ok) verts++; else rouges++; if (!ok || !process.env.SILENCE) console.log(`${ok ? '✅' : '❌'} ${quoi}${ok || detail == null ? '' : ' — ' + JSON.stringify(detail).slice(0, 600)}`); };

function juger(m, base, jetonsTexte) {
  dit(m.rebonds.length === 0, `J1 aucune courbe à rebond dans src/natif (${m.rebonds.length})`, m.rebonds.slice(0, 8));
  dit(m.rayons <= base.rayons, `J2 rayons distincts ${m.rayons} ≤ ${base.rayons}`);
  dit(m.ombres <= base.ombres, `J3 ombres distinctes ${m.ombres} ≤ ${base.ombres}`);
  dit(m.tailles <= base.tailles, `J4 tailles de texte distinctes ${m.tailles} ≤ ${base.tailles}`);
  dit(m.courbes <= base.courbes, `J5 courbes distinctes ${m.courbes} ≤ ${base.courbes}`);
  // J6 est MESURÉ, pas bloquant : chaque session en ajoute encore (cascade de couches) ; il deviendra bloquant à la phase 1.
  console.log(`${m.important <= base.important ? '·' : '⚠️'} J6 !important ${m.important} (départ ${base.important}) — mesuré, pas bloquant`);
  const manquent = JETONS.filter((j) => !new RegExp(j.replace(/[-]/g, '\\-') + '\\s*:').test(jetonsTexte));
  dit(!manquent.length, `J7 les ${JETONS.length} jetons du système sont dans jetons.css`, manquent);
}

const textes = fichiers(DOSSIER).map((f) => [f, fs.readFileSync(f, 'utf8')]);
const jetonsTexte = fs.readFileSync(path.join(DOSSIER, 'jetons.css'), 'utf8');
const m = mesurer(textes);
const arg = process.argv.slice(2);

if (arg.includes('--mesurer')) {
  const avant = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : null;
  const nouv = { rayons: m.rayons, ombres: m.ombres, tailles: m.tailles, courbes: m.courbes, important: m.important, mesure: new Date().toISOString().slice(0, 10) };
  if (avant && ['rayons', 'ombres', 'tailles', 'courbes', 'important'].some((k) => nouv[k] > avant[k])) { console.log('❌ --mesurer refuse une HAUSSE :', JSON.stringify({ avant, nouv })); process.exit(1); }
  fs.writeFileSync(BASE, JSON.stringify(nouv, null, 2) + '\n'); console.log('mesure de départ écrite :', JSON.stringify(nouv)); process.exit(0);
}
const base = JSON.parse(fs.readFileSync(BASE, 'utf8'));
juger(m, base, jetonsTexte);

if (arg.includes('--mutation')) {
  const muts = [
    ['un rebond', '.x{transition:transform 1s cubic-bezier(.2, 1.3, .4, 1)}', 'J1'],
    ['un rayon neuf', '.x{border-radius:13.37px}', 'J2'],
    ['une ombre neuve', '.x{box-shadow:0 3px 7px rgb(1 2 3 / .3)}', 'J3'],
    ['une taille neuve', '.x{font-size:13.37px}', 'J4'],
    ['un jeton retiré', null, 'J7'],
  ];
  let manquees = 0;
  for (const [nom, css, j] of muts) {
    const r0 = rouges; const v0 = verts; process.env.SILENCE = '1';
    const t2 = css ? [...textes, ['mutation.css', css]] : textes;
    juger(mesurer(t2), base, css ? jetonsTexte : jetonsTexte.replace(/--n-r-l\s*:/g, '--n-r-l-retire:'));
    const rougit = rouges > r0; rouges = r0; verts = v0; delete process.env.SILENCE;
    console.log(`${rougit ? '✅' : '❌'} mutation « ${nom} » ⇒ ${j} rouge`); if (!rougit) manquees++;
  }
  if (manquees) rouges += manquees;
}
console.log(`\n${rouges ? '❌' : '✅'} audit-jetons-uniques : ${verts} verts, ${rouges} rouges — rayons ${m.rayons}, ombres ${m.ombres}, tailles ${m.tailles}, courbes ${m.courbes}, !important ${m.important}`);
process.exitCode = rouges ? 1 : 0;
