#!/usr/bin/env node
// (1er janv., v20) Chaque catégorie de Paramètres a sa petite phrase dans les 5 langues : « Emails » montrait « pmc.sous.emails ».
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const ids = ['compte', 'plateformes', 'emails', 'extension', 'prix', 'ventes', 'rangement', 'argent', 'notifications', 'apparence', 'aide', 'securite-donnees'];
let ko = 0;
for (const l of ['fr', 'en', 'es', 'it', 'de']) {
  const d = path.join(R, 'src/i18n/langues', l), t = fs.readdirSync(d).map((f) => lire(`src/i18n/langues/${l}/${f}`)).join('\n');
  const m = ids.filter((i) => !new RegExp(`['"]pmc\\.sous\\.${i}['"]\\s*:`).test(t)); if (m.length) ko++;
  console.log((m.length ? '  ❌ ' : '  ok ') + l + (m.length ? ' : sans phrase ' + m.join(', ') : ''));
}
process.exit(ko ? 1 : 0);
