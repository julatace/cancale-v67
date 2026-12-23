// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES VERSIONS DE L'EXTENSION GARDÉES, FIGÉES (23 déc. 2026, idées 3 et 4)
//  node scripts/audit-ext-versions-gardees.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
//  V1 public/versions/index.json lisible, 1 à 3 versions, de la plus récente à la plus ancienne ;
//  V2 chaque zip existe, son empreinte et sa taille sont celles de l'index (un zip RÉÉCRIT est rouge) ;
//  V3 chaque zip se dézippe en UN dossier et son manifest.json porte la version de l'index ;
//  V4 chaque zip gardé est un contenu que `main` a servi (public/VRM-extension.zip à un commit de l'historique) ou celui
//     d'aujourd'hui — jamais un zip fabriqué ;
//  V5 la version d'aujourd'hui (public/VRM-extension.zip) est gardée (le train lance scripts/archiver-extension.cjs) ;
//  V6 aucun fichier du dossier hors de l'index.
//  --prouve : un zip réécrit, une version d'aujourd'hui pas gardée, un fichier en trop ⇒ chacun ROUGE.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync, execFileSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const GIT = process.env.VRM_GIT || path.join(__dirname, '..');
const { versionDuZip, sha, cmp } = require('./archiver-extension.cjs');
let ko = 0;
const dit = (ok, nom, d = '') => { if (!ok) ko++; if (!process.env.AUDIT_MUET) console.log(`${ok ? '✅' : '❌'} ${nom}${!ok && d ? ' — ' + String(d).slice(0, 300) : ''}`); };
const blob = (f) => execFileSync('git', ['hash-object', f], { encoding: 'utf8' }).trim();

function verifier(racine) {
  const D = path.join(racine, 'public', 'versions');
  let idx = null; try { idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')); } catch (_) {}
  const L = idx && Array.isArray(idx.versions) ? idx.versions : null;
  dit(!!L && L.length >= 1 && L.length <= 3 && L.every((x, i) => i === 0 || cmp(L[i - 1].version, x.version) > 0), 'V1 index lisible, 1 à 3 versions, de la plus récente à la plus ancienne', JSON.stringify(idx).slice(0, 200));
  if (!L) return;
  // Les contenus que `main` a servis (blobs de public/VRM-extension.zip dans l'historique).
  const ref = spawnSync('git', ['-C', GIT, 'rev-parse', '--verify', '-q', 'origin/main'], { encoding: 'utf8' }).status === 0 ? 'origin/main' : 'HEAD';
  const servis = new Set((spawnSync('git', ['-C', GIT, 'log', '--format=%H', '--first-parent', ref, '--', 'public/VRM-extension.zip'], { encoding: 'utf8', maxBuffer: 1 << 26 }).stdout || '').split('\n').filter(Boolean)
    .map((c) => (spawnSync('git', ['-C', GIT, 'rev-parse', `${c}:public/VRM-extension.zip`], { encoding: 'utf8' }).stdout || '').trim()).filter(Boolean));
  const actuel = path.join(racine, 'public', 'VRM-extension.zip');
  servis.add(blob(actuel));
  for (const x of L) {
    const f = path.join(D, String(x.fichier || ''));
    const existe = /^VRM-extension-\d+\.\d+\.\d+\.zip$/.test(String(x.fichier)) && fs.existsSync(f);
    dit(existe, `V2 ${x.version} : le zip existe`, x.fichier);
    if (!existe) continue;
    const o = fs.readFileSync(f);
    dit(sha(o) === x.sha256 && o.length === x.octets, `V2 ${x.version} : empreinte et taille de l'index (jamais réécrit)`);
    const dossiers = new Set(execFileSync('unzip', ['-Z1', f], { encoding: 'utf8' }).split('\n').filter(Boolean).map((l) => l.split('/')[0]));
    let v = null; try { v = versionDuZip(f); } catch (_) {}
    dit(dossiers.size === 1 && v === x.version && x.fichier === `VRM-extension-${x.version}.zip`, `V3 ${x.version} : un seul dossier, manifeste ${v}`);
    dit(servis.has(blob(f)), `V4 ${x.version} : un contenu que main a servi`);
  }
  let va = null; try { va = versionDuZip(actuel); } catch (_) {}
  dit(!!va && L.some((x) => x.version === va && x.sha256 === sha(fs.readFileSync(actuel))), `V5 la version d'aujourd'hui (${va}) est gardée — sinon : node scripts/archiver-extension.cjs`);
  const enTrop = fs.readdirSync(D).filter((n) => n !== 'index.json' && !L.some((x) => x.fichier === n));
  dit(enTrop.length === 0, 'V6 aucun fichier hors de l’index', enTrop.join(', '));
}

verifier(R);
const base = ko;
console.log(`\n${base ? '❌' : '✅'} audit-ext-versions-gardees : ${base} échec(s)`);
if (process.argv.includes('--prouve')) {
  const MUT = [
    ['un zip réécrit', (T) => { const f = path.join(T, 'public/versions', fs.readdirSync(path.join(T, 'public/versions')).find((n) => n.endsWith('.zip'))); fs.appendFileSync(f, 'x'); }],
    ['la version d’aujourd’hui pas gardée', (T) => { const i = JSON.parse(fs.readFileSync(path.join(T, 'public/versions/index.json'), 'utf8')); const v0 = i.versions.shift(); fs.unlinkSync(path.join(T, 'public/versions', v0.fichier)); fs.writeFileSync(path.join(T, 'public/versions/index.json'), JSON.stringify(i)); }],
    ['un fichier en trop', (T) => fs.writeFileSync(path.join(T, 'public/versions/VRM-extension-9.9.9.zip'), 'x')],
  ];
  let rouges = 0;
  for (const [nom, muter] of MUT) {
    const T = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-vg-'));
    fs.mkdirSync(path.join(T, 'public'), { recursive: true });
    fs.cpSync(path.join(R, 'public/versions'), path.join(T, 'public/versions'), { recursive: true });
    fs.copyFileSync(path.join(R, 'public/VRM-extension.zip'), path.join(T, 'public/VRM-extension.zip'));
    muter(T); ko = 0; process.env.AUDIT_MUET = '1'; verifier(T); delete process.env.AUDIT_MUET;
    fs.rmSync(T, { recursive: true, force: true });
    if (ko) rouges++;
    console.log(`${ko ? '✅' : '❌'} mutation « ${nom} » ⇒ ${ko ? 'ROUGE' : 'encore vert'}`);
  }
  console.log(`${rouges === MUT.length ? '✅' : '❌'} ${rouges}/${MUT.length} mutations rouges`);
  process.exit(!base && rouges === MUT.length ? 0 : 1);
}
process.exit(base ? 1 : 0);
