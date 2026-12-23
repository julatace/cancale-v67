#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUCUN DOSSIER TEMPORAIRE D'AUDIT DANS LE DÉPÔT   —   node scripts/audit-arbre-sans-mutation.cjs
//  (23 déc., train ext 16) Le 23 déc., `.agir-boutons-mut-Goz2XP/` (4 319 fichiers, le dossier de mutation
//  d'audit-agir-boutons) a été commité par erreur dans la #2413 puis recopié dans une autre branche.
//  1. Chaque préfixe de dossier temporaire qu'un script crée DANS le dépôt (mkdtemp sur un chemin joint à la racine
//     ou à un dossier du dépôt, préfixe commençant par un point) est relevé dans le code des scripts ;
//  2. aucun fichier SUIVI par git (`git ls-files`) n'est sous un dossier qui porte un de ces préfixes ;
//  3. `.gitignore` les ignore tous (`git check-ignore` sur un chemin d'essai de chaque préfixe).
//  `--prouve` : la règle 2 juge une liste inventée qui contient le dossier du 23 déc. et DOIT la refuser.
//  `--arbre <commit>` : juge l'arbre d'un commit (ex. c8742263ce, qui portait le dossier : rouge).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const R = path.join(__dirname, '..');
let rouges = 0;
const dit = (ok, quoi, detail) => { if (ok) console.log('  ✓ ' + quoi); else { rouges++; console.log('  ✗ ' + quoi + (detail ? ' — ' + detail : '')); } };

// 1. Les préfixes, lus dans le code (un nouveau script qui crée son dossier dans le dépôt est pris d'office).
function prefixes() {
  const out = new Set();
  const parcourir = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (!/^(node_modules|captures|fx)$/.test(e.name)) parcourir(p); continue; }
      if (!/\.(c?js|mjs)$/.test(e.name)) continue;
      const t = fs.readFileSync(p, 'utf8');
      for (const m of t.matchAll(/mkdtempSync\(\s*path\.join\(([^)]*?),\s*'(\.[^'\/]+)'\s*\)/g)) {
        if (/tmpdir|TMP\b|\btmp\b/i.test(m[1])) continue;   // un dossier du système, hors dépôt
        out.add(m[2]);
      }
    }
  };
  parcourir(path.join(R, 'scripts'));
  return [...out].sort();
}
// 2. La règle : un fichier suivi dont UN des dossiers commence par un préfixe temporaire (ou ressemble à un dossier de mutation).
function suivisInterdits(fichiers, pref) {
  return fichiers.filter((f) => f.split('/').slice(0, -1).some((d) => pref.some((p) => d.startsWith(p)) || /^\.[a-z0-9-]*-mut-/i.test(d)));
}

const PREF = prefixes();
if (process.argv.includes('--prouve')) {
  const faux = ['src/App.jsx', '.agir-boutons-mut-Goz2XP/src/App.jsx', 'api/_lib/.mut-ab12/x.js', 'src/agir/.mutation-zz/a.js'];
  const pris = suivisInterdits(faux, PREF);
  dit(pris.length === 3 && !pris.includes('src/App.jsx'), 'preuve : le dossier du 23 déc. et deux autres sont refusés, src/App.jsx non', JSON.stringify(pris));
  process.exit(rouges ? 1 : 0);
}
dit(PREF.length >= 5 && PREF.includes('.agir-boutons-mut-'), `préfixes relevés dans les scripts (${PREF.join(' ')})`);
let suivis = null;
const iA = process.argv.indexOf('--arbre');
try { suivis = execFileSync('git', iA > 0 ? ['ls-tree', '-r', '-z', '--name-only', process.argv[iA + 1]] : ['ls-files', '-z'], { cwd: R, maxBuffer: 1 << 28 }).toString().split('\0').filter(Boolean); } catch (_) {}
if (!suivis) { console.log('  — pas de dépôt git lisible : règles 2 et 3 non jugées'); process.exit(0); }
const mauvais = suivisInterdits(suivis, PREF);
dit(mauvais.length === 0, 'aucun fichier suivi dans un dossier temporaire d’audit', mauvais.length + ' fichier(s), ex. ' + mauvais.slice(0, 3).join(', '));
const nonIgnores = PREF.filter((p) => {
  try { execFileSync('git', ['check-ignore', '-q', '--no-index', p + 'Essai9/a.js'], { cwd: R }); return false; } catch (_) { return true; }
});
dit(nonIgnores.length === 0, '.gitignore ignore chaque préfixe', nonIgnores.join(' '));
console.log(rouges ? `❌ audit-arbre-sans-mutation : ${rouges} rouge(s)` : '✅ audit-arbre-sans-mutation : aucun dossier temporaire d’audit dans le dépôt');
process.exit(rouges ? 1 : 0);
