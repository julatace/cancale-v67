#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LE PAQUET DU CHROME WEB STORE, PRÊT À ENVOYER (11 déc., ext. 5.613 — 2026-12-11-extension-autonome.md)
//      node scripts/paquet-chrome-store.cjs <dossier-de-sortie>
//  Fabrique dans le dossier (jamais dans public/, jamais dans le dépôt) :
//    · VRM-chromium.zip : `manifest.json` À LA RACINE (la boutique l'exige), par `zip-extension.cjs --store --sans-public` ;
//    · visuels/ : les 5 captures et les tuiles (docs/boutiques/visuels, données d'exemple) ;
//    · A-LIRE.txt : la version, les autorisations, et où sont les textes à coller.
//  Puis VÉRIFIE le paquet : manifeste à la racine, même version que le code, ni `update_url` ni `key` (posés par la
//  boutique, jamais par nous), aucun `eval(` ni `new Function(` dans les scripts (règle « pas de code distant »).
//  Aucun compte n'est créé, rien n'est publié : l'envoi est le geste de Julien (docs/chrome-web-store/README.md).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const sortie = process.argv[2] ? path.resolve(process.argv[2]) : '';
if (!sortie) { console.error('Usage : node scripts/paquet-chrome-store.cjs <dossier-de-sortie>'); process.exit(2); }
if (sortie.startsWith(RACINE + path.sep)) { console.error('Le dossier de sortie doit être HORS du dépôt (dépôt public).'); process.exit(2); }
fs.mkdirSync(sortie, { recursive: true });
const zip = path.join(sortie, 'VRM-chromium.zip');
try { fs.unlinkSync(zip); } catch (_) {}
execFileSync(process.execPath, [path.join(__dirname, 'zip-extension.cjs'), '--store', zip, '--sans-public'], { stdio: 'inherit' });

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'paquet-store-'));
execFileSync('unzip', ['-q', zip, '-d', tmp]);
const erreurs = [];
const man = (() => { try { return JSON.parse(fs.readFileSync(path.join(tmp, 'manifest.json'), 'utf8')); } catch (_) { return null; } })();
const code = /const CODE_VERSION = '([\d.]+)'/.exec(fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'background.js'), 'utf8'));
if (!man) erreurs.push('manifest.json absent de la racine du zip');
else {
  if (!code || man.version !== code[1]) erreurs.push(`version du manifeste ${man.version} ≠ CODE_VERSION ${code && code[1]}`);
  if (man.update_url) erreurs.push('update_url présent (la boutique le pose elle-même)');
  if (man.key) erreurs.push('« key » présent (la boutique donne l’identifiant)');
  if (man.manifest_version !== 3) erreurs.push('Manifest V3 exigé');
}
for (const f of fs.readdirSync(tmp)) {
  if (!/\.js$/.test(f)) continue;
  const s = fs.readFileSync(path.join(tmp, f), 'utf8');
  if (/\beval\s*\(|new\s+Function\s*\(/.test(s)) erreurs.push(`${f} : eval / new Function (refusé par le Store)`);
}
const vis = path.join(RACINE, 'docs', 'boutiques', 'visuels');
fs.mkdirSync(path.join(sortie, 'visuels'), { recursive: true });
for (const f of fs.readdirSync(vis)) if (/\.png$/.test(f)) fs.copyFileSync(path.join(vis, f), path.join(sortie, 'visuels', f));
const perms = man ? (man.permissions || []).join(', ') : '';
const hotes = man ? (man.host_permissions || []).join('\n  ') : '';
fs.writeFileSync(path.join(sortie, 'A-LIRE.txt'), [
  `VRM ${man ? man.version : '?'} — paquet du Chrome Web Store`,
  '',
  'Le pas à pas : docs/chrome-web-store/README.md (dépôt) puis docs/passation/2026-12-11-extension-autonome.md.',
  'Les textes à coller (fiche, objectif unique, justifications, données) : docs/boutiques/chrome-web-store.md.',
  'Politique de confidentialité : https://vrm.center/legal/extension.html',
  'Code distant : NON (la configuration signée est des données).',
  '',
  `Autorisations : ${perms}`,
  `Hôtes :\n  ${hotes}`,
  '',
].join('\n'));
fs.rmSync(tmp, { recursive: true, force: true });
if (erreurs.length) { console.error('✗ Paquet NON prêt :\n  ' + erreurs.join('\n  ')); process.exit(1); }
console.log(`✓ ${zip}\n✓ ${path.join(sortie, 'visuels')} (${fs.readdirSync(path.join(sortie, 'visuels')).length} images)\n✓ ${path.join(sortie, 'A-LIRE.txt')}`);
