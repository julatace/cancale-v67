#!/usr/bin/env node
// Recopie LA règle « ce colis est retiré » (src/achats/achatsRetires.js, bloc <retrait-prouve-regle>) dans vinted-sync-extension/background.js,
// entre les mêmes marqueurs. `--verifie` : n'écrit rien, sort en 1 si la copie diffère (audit-cases-achats-ventes l'appelle).
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), SRC = path.join(R, 'src', 'achats', 'achatsRetires.js'), BG = path.join(R, 'vinted-sync-extension', 'background.js');
const DEB = '// <retrait-prouve-regle>', FIN = '// </retrait-prouve-regle>';
const bloc = (s) => { const i = s.indexOf(DEB + '\n'), j = s.indexOf(FIN); if (i < 0 || j < i) throw new Error('marqueurs absents'); return s.slice(i, j + FIN.length); };
const src = bloc(fs.readFileSync(SRC, 'utf8')), bg = fs.readFileSync(BG, 'utf8'), la = bloc(bg);
if (process.argv.includes('--verifie')) { console.log(la === src ? '✅ la copie de la règle du retrait est identique' : '❌ copie différente de src/achats/achatsRetires.js'); process.exit(la === src ? 0 : 1); }
fs.writeFileSync(BG, bg.replace(la, () => src));
console.log('✓ règle du retrait recopiée (background.js)');
