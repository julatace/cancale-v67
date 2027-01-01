#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  docs/web-store/VRM-depot-images.zip — LES IMAGES DE LA BOUTIQUE EN UN SEUL TÉLÉCHARGEMENT (1er janv. 2027)
// ════════════════════════════════════════════════════════════════════════════
//  Julien ne télécharge pas 28 images une à une : un zip, un dossier par langue, la première d'abord.
//  Mêmes images ⇒ même zip, octet pour octet (date fixe, PNG rangés tels quels). `--verifier` : rend 1 s'il a vieilli.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const IM = path.join(__dirname, '..', 'docs', 'web-store', 'images');
const SORTIE = path.join(__dirname, '..', 'docs', 'web-store', 'VRM-depot-images.zip');
const DOSSIERS = { fr: '1-francais', en: '2-anglais', es: '3-espagnol', it: '4-italien', de: '5-allemand' };
const COMMUN = '0-pour-toutes-les-langues';

// [[nom dans le zip, chemin de l'image], …]
function contenu() {
  const png = (d) => fs.readdirSync(d).filter((f) => f.endsWith('.png')).sort();
  return [...png(IM).map((f) => [`${COMMUN}/${f}`, path.join(IM, f)]),
    ...Object.entries(DOSSIERS).flatMap(([l, d]) => png(path.join(IM, l)).map((f) => [`${d}/${f}`, path.join(IM, l, f)]))];
}
function fabriquerZip(liste = contenu()) {
  const corps = [], table = []; let pos = 0;
  for (const [nom, f] of liste) {
    const n = Buffer.from(nom), d = fs.readFileSync(f), t = Buffer.alloc(26);
    t.writeUInt16LE(20, 0); t.writeUInt16LE(0x0800, 2); t.writeUInt16LE(0, 4); t.writeUInt16LE(0, 6); t.writeUInt16LE(0x5C21, 8);   // rangé tel quel ; 1er janv. 2026
    t.writeUInt32LE(zlib.crc32(d), 10); t.writeUInt32LE(d.length, 14); t.writeUInt32LE(d.length, 18); t.writeUInt16LE(n.length, 22);
    const suite = Buffer.alloc(14), local = Buffer.concat([Buffer.from('PK\x03\x04'), t, n, d]);
    suite.writeUInt32LE(pos, 10);
    table.push(Buffer.concat([Buffer.from('PK\x01\x02'), Buffer.from([20, 0]), t, suite, n]));
    corps.push(local); pos += local.length;
  }
  const c = Buffer.concat(table), fin = Buffer.alloc(18);
  fin.writeUInt16LE(liste.length, 4); fin.writeUInt16LE(liste.length, 6); fin.writeUInt32LE(c.length, 8); fin.writeUInt32LE(pos, 12);
  return Buffer.concat([...corps, c, Buffer.from('PK\x05\x06'), fin]);
}
module.exports = { SORTIE, DOSSIERS, COMMUN, contenu, fabriquerZip };
if (require.main === module) {
  const z = fabriquerZip();
  if (process.argv.includes('--verifier')) {
    const ok = fs.existsSync(SORTIE) && z.equals(fs.readFileSync(SORTIE));
    console.log(ok ? '✅ le zip = les images' : '❌ VRM-depot-images.zip a vieilli : node scripts/web-store-zip-images.cjs'); process.exit(ok ? 0 : 1);
  }
  fs.writeFileSync(SORTIE, z); console.log(`✓ docs/web-store/VRM-depot-images.zip (${contenu().length} images, ${Math.round(z.length / 1024)} Ko)`);
}
