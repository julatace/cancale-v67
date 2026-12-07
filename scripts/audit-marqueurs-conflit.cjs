#!/usr/bin/env node
// (7 déc., train #1675) AUCUN MARQUEUR DE CONFLIT DANS CE QUI EST SERVI.
// main 640285fe servait public/VRM-Orion-installation.txt avec « <<<<<<< HEAD … ======= … >>>>>>> origin/main » :
// une fusion résolue à moitié, téléchargée telle quelle par les utilisateurs d'Orion. Aucun contrôle ne le voyait
// (zip-extension.cjs ne remplace que la ligne de version, `node --check` ne lit pas un .txt).
// Règle : aucune ligne qui COMMENCE par « <<<<<<< », « >>>>>>> » ou qui EST « ======= » dans les fichiers suivis
// de public/, src/, api/, vinted-sync-extension/ (les binaires sont sautés : un octet nul ⇒ pas du texte).
// Usage : node scripts/audit-marqueurs-conflit.cjs [racine]   (racine : un autre arbre, pour prouver le rouge)
'use strict';
const fs = require('fs');
const path = require('path');

const RACINE = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const DOSSIERS = ['public', 'src', 'api', 'vinted-sync-extension'];
const MARQUEUR = /^(<{7}(?: |$)|>{7}(?: |$)|={7}$)/;

function fichiers(dir) {
  const out = [];
  let ents = [];
  try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { return out; }
  for (const e of ents) {
    if (e.name === 'node_modules' || e.name === '.git') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...fichiers(p));
    else if (e.isFile()) out.push(p);
  }
  return out;
}

const fautes = [];
let lus = 0;
for (const d of DOSSIERS) {
  for (const f of fichiers(path.join(RACINE, d))) {
    let buf;
    try { buf = fs.readFileSync(f); } catch (_) { continue; }
    if (buf.includes(0)) continue;   // binaire (zip, xpi, images, polices)
    lus++;
    const lignes = buf.toString('utf8').split(/\r?\n/);
    lignes.forEach((l, i) => { if (MARQUEUR.test(l)) fautes.push(`${path.relative(RACINE, f)}:${i + 1}: ${l.slice(0, 60)}`); });
  }
}

if (lus < 50) { console.error(`✗ seulement ${lus} fichiers lus sous ${RACINE} : mauvaise racine ?`); process.exit(1); }
if (fautes.length) {
  console.error(`✗ ${fautes.length} marqueur(s) de conflit dans ce qui est servi :`);
  for (const f of fautes.slice(0, 40)) console.error('  ' + f);
  process.exit(1);
}
console.log(`✓ aucun marqueur de conflit (${lus} fichiers texte lus dans ${DOSSIERS.join(', ')})`);
