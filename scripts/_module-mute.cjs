// Outil des audits du lot messages-favoris-21dec : charge un module ESM SANS import (règle pure) depuis son texte, éventuellement
// MUTÉ (une règle retirée) — pour prouver qu'un contrôle passe au rouge sans la règle. Le texte muté vit dans un dossier
// temporaire, jamais dans le dépôt.
const fs = require('fs'), os = require('os'), path = require('path');
const { pathToFileURL } = require('url');
async function chargerModule(fichier, mutations = []) {
  let s = fs.readFileSync(fichier, 'utf8');
  for (const [a, b] of mutations) {
    if (!s.includes(a)) throw new Error(`mutation introuvable dans ${path.basename(fichier)} : ${a.slice(0, 80)}`);
    s = s.split(a).join(b);
  }
  if (/^\s*import\s/m.test(s)) throw new Error(`${path.basename(fichier)} importe un autre module : pas une règle pure`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mute-'));
  const f = path.join(dir, path.basename(fichier).replace(/\.js$/, '.mjs'));
  fs.writeFileSync(f, s);
  try { return await import(pathToFileURL(f).href); } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
}
module.exports = { chargerModule };
