// Le banc des milliers (scripts/charge/banc-milliers.cjs) en CI : 6 gros vendeurs (matin, soir, widget)
// puis 2 000 vendeurs (balayages, réception d'un e-mail). Rouge si une régression revient : un gros vendeur
// relit plus que ses seuils, un balayage grandit plus vite que N, un e-mail relit le registre de tous.
// Le palier 5 000 se lance à la main : `node scripts/charge/banc-milliers.cjs` (2 000 puis 5 000).
'use strict';
const { spawnSync } = require('child_process');
const path = require('path');
const r = spawnSync(process.execPath, ['--max-old-space-size=3072', path.join(__dirname, 'charge', 'banc-milliers.cjs')], {
  stdio: 'inherit',
  env: { ...process.env, MILLIERS: process.env.MILLIERS || '2000' },
});
process.exit(r.status === null ? 1 : r.status);
