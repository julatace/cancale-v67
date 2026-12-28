#!/usr/bin/env node
// Recopie LA règle du litige lu dans la conversation (src/litigeFil.js, bloc <litige-fil-regle>) :
//   · dans vinted-sync-extension/background.js, entre les mêmes marqueurs (le bloc tel quel) ;
//   · dans api/_lib/litige-fil.js (le fichier entier, tel quel).
// `--verifie` : n'écrit rien, sort en 1 si une copie diffère de la source (audit-litige-vente.cjs l'appelle).
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const SRC = path.join(R, 'src', 'litigeFil.js'), BG = path.join(R, 'vinted-sync-extension', 'background.js'), API = path.join(R, 'api', '_lib', 'litige-fil.js');
const DEB = '// <litige-fil-regle>', FIN = '// </litige-fil-regle>';
function bloc(s, nom) { const i = s.indexOf(DEB), j = s.indexOf(FIN); if (i < 0 || j < i) throw new Error('bloc absent : ' + nom); return s.slice(i, j + FIN.length); }
const src = fs.readFileSync(SRC, 'utf8'), b = bloc(src, SRC);
const verifie = process.argv.includes('--verifie');
const bg = fs.readFileSync(BG, 'utf8');
let api = ''; try { api = fs.readFileSync(API, 'utf8'); } catch (_) {}
const ecarts = [];
let bgBloc = ''; try { bgBloc = bloc(bg, BG); } catch (_) {}
if (bgBloc !== b) ecarts.push('background.js');
if (api !== src) ecarts.push('api/_lib/litige-fil.js');
if (verifie) { console.log(ecarts.length ? `❌ copies différentes de src/litigeFil.js : ${ecarts.join(', ')}` : '✅ les copies de la règle des litiges sont identiques'); process.exit(ecarts.length ? 1 : 0); }
if (!bgBloc) throw new Error('marqueurs absents de background.js : posez « ' + DEB + ' » / « ' + FIN + ' » une fois');
fs.writeFileSync(BG, bg.replace(bgBloc, () => b));
fs.writeFileSync(API, src);
console.log('✓ règle des litiges recopiée (background.js, api/_lib/litige-fil.js)');
