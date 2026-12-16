#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT « AUCUN ATTRIBUT JSX EN DOUBLE » (15 déc., revue parfaite C).
//  Un élément JSX qui porte deux fois le même attribut (`aria-label={tr('fd.fermer')} aria-label={tr('bd.fermer')}`)
//  compile sans erreur : seul le DERNIER compte, l'autre est mort, et vite le signale en avertissement noyé dans le build.
//  Ce contrôle passe chaque fichier de src/ par esbuild (le même analyseur que le build) et échoue sur tout avertissement
//  « Duplicate "x" attribute ». Rouge sur 37cb30cc26 (4 boutons « × » de Comptabilite.jsx).
//  --mutation : pose un doublon dans une copie en mémoire ⇒ doit être rouge.
// ═════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const esbuild = require('esbuild');
const R = path.join(__dirname, '..');
const SRC = path.join(R, 'src');
const fichiers = [];
(function tour(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'node_modules') tour(f); } else if (/\.(jsx|js|mjs)$/.test(e.name)) fichiers.push(f); } })(SRC);
const doublons = (code, nom) => {
  let r; try { r = esbuild.transformSync(code, { loader: 'jsx', jsx: 'preserve', logLevel: 'silent', sourcefile: nom }); } catch (e) { return (e.warnings || []).concat(e.errors || []).filter((w) => /Duplicate ".*" attribute/.test(w.text)); }
  return (r.warnings || []).filter((w) => /Duplicate ".*" attribute/.test(w.text));
};
if (process.argv.includes('--mutation')) {
  const m = doublons('export const X = () => <button aria-label="a" aria-label="b">x</button>;', 'mutation.jsx');
  console.log(m.length ? '✅ mutation attrapée (doublon posé ⇒ rouge)' : '❌ mutation NON attrapée');
  process.exit(m.length ? 0 : 1);
}
let ko = 0;
for (const f of fichiers) {
  const code = fs.readFileSync(f, 'utf8');
  if (!/<[A-Za-z]/.test(code)) continue;
  for (const w of doublons(code, path.relative(R, f))) { ko++; console.log(`❌ ${path.relative(R, f)}:${w.location ? w.location.line : '?'} — ${w.text}`); }
}
console.log(ko ? `\n${ko} attribut(s) JSX en double` : `✅ aucun attribut JSX en double (${fichiers.length} fichiers)`);
process.exit(ko ? 1 : 0);
