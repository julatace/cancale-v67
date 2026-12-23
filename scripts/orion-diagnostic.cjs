// ═══════════════════════════════════════════════════════════════════════════
// LE PAQUET ORION « MINIMAL » DE DIAGNOSTIC (23 déc., « Orion ne veut pas installer l'extension »)
// ═══════════════════════════════════════════════════════════════════════════
// Sans le message exact d'Orion, on sépare les causes possibles par des essais sur SON iPhone :
//   1. public/VRM-Orion-diagnostic-minimal.xpi (et -dossier.zip) : une extension VIDE (une fenêtre qui dit « Orion accepte
//      les extensions de fichier »), son propre identifiant (vrm-diagnostic@vrm.center : jamais en conflit avec VRM installé).
//      Refusée ⇒ Orion lui-même (réglage « extensions Firefox », mode Compatibilité, version d'Orion) — pas le paquet VRM.
//   2. public/VRM-Orion-diagnostic-5.742.0.xpi : le blob Git ORIGINAL de la 5.742 (moins de 10 Mio dézippé, avant tout
//      ajout de 5.761 à 5.771), pas un paquet reconstruit (empreinte : scripts/orion-diagnostic.json).
// Aucun des deux ne se connecte, ne lit ni n'écrit quoi que ce soit chez VRM ou Vinted. Le paquet VRM n'est pas touché.
// Usage : node scripts/orion-diagnostic.cjs   (réécrit les deux fichiers minimaux ; le blob 5.742 vient de Git)
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { execFileSync } = require('child_process');
const racine = path.join(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-orion-diag-'));
const d = path.join(tmp, 'VRM-Orion-diagnostic');
fs.mkdirSync(d);
const manifeste = {
  manifest_version: 2,
  name: 'VRM — diagnostic Orion',
  version: '1.0.0',
  description: 'Essai d’installation : une extension vide, sans aucun droit sur un site.',
  permissions: ['storage'],
  browser_action: { default_title: 'VRM diagnostic', default_popup: 'diagnostic.html', default_icon: { 16: 'icon-16.png', 32: 'icon-32.png', 48: 'icon-48.png', 128: 'icon-128.png' } },
  icons: { 16: 'icon-16.png', 32: 'icon-32.png', 48: 'icon-48.png', 128: 'icon-128.png' },
  browser_specific_settings: { gecko: { id: 'vrm-diagnostic@vrm.center' } },
};
fs.writeFileSync(path.join(d, 'manifest.json'), JSON.stringify(manifeste, null, 2) + '\n');
fs.writeFileSync(path.join(d, 'diagnostic.html'), '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>VRM diagnostic</title>'
  + '<body style="font:16px -apple-system,system-ui,sans-serif;padding:16px;min-width:260px"><b>Orion accepte les extensions installées depuis un fichier.</b>'
  + '<p>Tu peux supprimer « VRM — diagnostic Orion », puis installer VRM-Orion.</p></body>\n');
for (const t of [16, 32, 48, 128]) fs.copyFileSync(path.join(racine, 'vinted-sync-extension', `icon-${t}.png`), path.join(d, `icon-${t}.png`));
for (const f of fs.readdirSync(d)) fs.chmodSync(path.join(d, f), 0o644);
fs.chmodSync(d, 0o755);
const xpi = path.join(racine, 'public', 'VRM-Orion-diagnostic-minimal.xpi');
const dz = path.join(racine, 'public', 'VRM-Orion-diagnostic-minimal-dossier.zip');
for (const f of [xpi, dz]) fs.rmSync(f, { force: true });
execFileSync('zip', ['-qrX', xpi, ...fs.readdirSync(d).sort()], { cwd: d });
execFileSync('zip', ['-qrX', dz, 'VRM-Orion-diagnostic'], { cwd: tmp });
fs.rmSync(tmp, { recursive: true, force: true });
const h = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
console.log('✓ public/VRM-Orion-diagnostic-minimal.xpi', h(xpi));
console.log('✓ public/VRM-Orion-diagnostic-minimal-dossier.zip', h(dz));
