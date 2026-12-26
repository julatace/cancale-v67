#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  GARDER LE ZIP D'UNE VERSION DE L'EXTENSION, FIGÉ (23 déc. 2026, idées 3 et 4 : « version d'abord pour moi », « revenir »)
//  node scripts/archiver-extension.cjs            — à lancer APRÈS chaque `public/VRM-extension.zip` régénéré (train de l'extension)
// ════════════════════════════════════════════════════════════════════════════
// Copie `public/VRM-extension.zip` en `public/versions/VRM-extension-<version>.zip` (la version lue DANS le zip, son
// manifest.json) et l'inscrit dans `public/versions/index.json` ({ version, fichier, sha256, octets }). Ainsi :
//   · l'app peut proposer à un client la version « pour tous » quand une plus récente n'est servie qu'au propriétaire ;
//   · l'Administration peut faire « Revenir à la version d'avant » : son zip est encore servi.
// RÈGLES : une version gardée ne change JAMAIS de contenu (même version, autre contenu ⇒ refus, code 1 : il faut un
// nouveau numéro) ; on garde les GARDEES dernières versions (les plus anciennes sont retirées du dossier ; git les garde).
// Coût dans le dépôt : nul pour la plus récente (même contenu que public/VRM-extension.zip ⇒ même objet git).
// Gardé par scripts/audit-ext-versions-gardees.cjs.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { execFileSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const GARDEES = 3;
const DOSSIER = path.join(R, 'public', 'versions');
const INDEX = path.join(DOSSIER, 'index.json');
const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
function versionDuZip(f) {
  const liste = execFileSync('unzip', ['-Z1', f], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const m = liste.find((x) => /^[^/]+\/manifest\.json$/.test(x));
  if (!m) throw new Error('manifest.json introuvable dans ' + f);
  return JSON.parse(execFileSync('unzip', ['-p', f, m], { encoding: 'utf8' })).version;
}
function lireIndex() { try { const j = JSON.parse(fs.readFileSync(INDEX, 'utf8')); return Array.isArray(j.versions) ? j.versions : []; } catch (_) { return []; } }
module.exports = { versionDuZip, lireIndex, DOSSIER, INDEX, sha, cmp, GARDEES };

if (require.main === module) {
  const zip = process.argv[2] ? path.resolve(process.argv[2]) : path.join(R, 'public', 'VRM-extension.zip');   // un autre zip : une version servie avant (git show <commit>:public/VRM-extension.zip)
  const octets = fs.readFileSync(zip);
  const version = versionDuZip(zip);
  if (!/^\d+\.\d+\.\d+$/.test(String(version))) { console.error('version illisible : ' + version); process.exit(1); }
  fs.mkdirSync(DOSSIER, { recursive: true });
  let versions = lireIndex();
  const deja = versions.find((x) => x.version === version);
  const empreinte = sha(octets);
  if (deja && deja.sha256 !== empreinte) { console.error(`❌ la ${version} est déjà gardée avec un AUTRE contenu : une version publiée ne change jamais — monte le numéro.`); process.exit(1); }
  const fichier = `VRM-extension-${version}.zip`;
  if (!deja) { fs.writeFileSync(path.join(DOSSIER, fichier), octets); versions.push({ version, fichier, sha256: empreinte, octets: octets.length }); }
  versions.sort((a, b) => cmp(b.version, a.version));
  for (const x of versions.slice(GARDEES)) { try { fs.unlinkSync(path.join(DOSSIER, x.fichier)); } catch (_) {} }
  versions = versions.slice(0, GARDEES);
  fs.writeFileSync(INDEX, JSON.stringify({ format: 1, versions }, null, 2) + '\n');
  console.log(`✅ ${deja ? 'déjà gardée' : 'gardée'} : ${version} · versions servies : ${versions.map((x) => x.version).join(', ')}`);
}
