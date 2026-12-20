// ════════════════════════════════════════════════════════════════════════════
//  LE ZIP DE « VRM APPRENTIE » (19 déc.) — node scripts/zip-apprentie.cjs
//  public/VRM-Apprentie.zip se dézippe en UN dossier `VRM-Apprentie/` (règle de Julien, §2.6), exactement
//  vrm-apprentie-extension/. Avant : regle-page.js redevient la copie octet pour octet de regle.js (Chrome n'injecte
//  un même fichier qu'une fois par page : la règle du monde de la page porte un autre nom, jamais un autre contenu).
//  Ne touche NI à l'extension principale NI à ses zips (scripts/zip-extension.cjs).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const racine = path.resolve(__dirname, '..');
const src = path.join(racine, 'vrm-apprentie-extension');
fs.copyFileSync(path.join(src, 'regle.js'), path.join(src, 'regle-page.js'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'zip-apprentie-'));
const d = path.join(tmp, 'VRM-Apprentie');
fs.cpSync(src, d, { recursive: true });
// Dates fixes : un même contenu donne le même zip.
const fixe = new Date('2026-12-19T12:00:00Z');
for (const f of fs.readdirSync(d)) fs.utimesSync(path.join(d, f), fixe, fixe);
fs.utimesSync(d, fixe, fixe);
const sortie = path.join(racine, 'public', 'VRM-Apprentie.zip');
fs.rmSync(sortie, { force: true });
execFileSync('zip', ['-qrX', sortie, 'VRM-Apprentie'], { cwd: tmp });
fs.rmSync(tmp, { recursive: true, force: true });
const v = JSON.parse(fs.readFileSync(path.join(src, 'manifest.json'), 'utf8')).version;
console.log('✓', path.relative(racine, sortie), '— VRM Apprentie', v);
