#!/usr/bin/env node
// La copie de src/relierExt/deltas.js dans background.js (<relier-deltas>) — refabriquée par script, jamais modifiée à la main (§11).
//   node scripts/relier-extension.cjs            → vérifie (sortie 1 si la copie a vieilli)
//   node scripts/relier-extension.cjs --recopie  → la refabrique
'use strict';
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src', 'relierExt', 'deltas.js'), FOND = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const BLOC = /(\/\/ <relier-deltas>[^\n]*\n)([\s\S]*?)(\/\/ <\/relier-deltas>)/;
function copie() {
  const src = fs.readFileSync(SRC, 'utf8');
  const noms = [...src.matchAll(/^export (?:const|function) ([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
  for (const l of src.split('\n').filter((x) => /^export const [A-Z_]/.test(x))) for (const m of l.matchAll(/(?:^export const |, )([A-Z_][A-Z0-9_]*) = /g)) if (!noms.includes(m[1])) noms.push(m[1]);
  const corps = src.replace(/^export /gm, '');
  return `const RELIER_DELTAS = (() => {\n${corps}return Object.freeze({ ${noms.join(', ')} });\n})();\n`;
}
function verifier() {
  const t = fs.readFileSync(FOND, 'utf8'), m = BLOC.exec(t);
  return { t, m, ok: !!m && m[2] === copie() };
}
module.exports = { copie, verifier };
if (require.main === module) {
  if (process.argv.includes('--recopie')) {
    const { t, m } = verifier(); if (!m) { console.error('balises <relier-deltas> absentes de background.js'); process.exit(1); }
    fs.writeFileSync(FOND, t.replace(BLOC, (_, a, __, c) => a + copie() + c)); console.log('✅ <relier-deltas> refabriqué');
  } else { const { ok } = verifier(); console.log(`  ${ok ? '✅' : '❌'} <relier-deltas> du fond : la copie à jour de src/relierExt/deltas.js${ok ? '' : ' — lancer node scripts/relier-extension.cjs --recopie'}`); process.exit(ok ? 0 : 1); }
}
