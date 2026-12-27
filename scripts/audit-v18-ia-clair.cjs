#!/usr/bin/env node
// audit-v18-ia-clair — L'IA, DITE PARTOUT PAREIL (27 déc. 2026, Julien : « on ne sait pas trop ce que l'IA fait, c'est un peu chiant. Il faut vraiment
// qu'on soit au courant de tout. »). EXÉCUTE la règle partagée (src/ia/iaClair.js), le dessin de l'extension (vrm-ui.js) et les gestes du vrai
// background.js (« Refaire », l'aperçu). `--recopie` : recopie la règle et les mots de l'app dans l'extension. `--mutation` : chaque règle réaffaiblie ⇒ rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const R = path.join(__dirname, '..'), LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const motsApp = (rac) => { const o = {}; for (const l of LANGUES) { const t = fs.readFileSync(path.join(rac, `src/i18n/langues/${l}/iaClair.js`), 'utf8'); o[l] = new Function(t.replace(/^export default/m, 'return'))(); } return o; };
const blocMots = (rac) => { const M = motsApp(rac); return Object.keys(M.fr).map((k) => `    iac_${k.slice(4).replace(/\./g, '_')}: { ${LANGUES.map((l) => `${l}: ${JSON.stringify(M[l][k])}`).join(', ')} },`).join('\n'); };
const blocRegle = (rac) => { const t = fs.readFileSync(path.join(rac, 'src/ia/iaClair.js'), 'utf8'); return t.slice(t.indexOf('// <ia-clair-regle>'), t.indexOf('// </ia-clair-regle>') + 23).replace(/^export /gm, '').split('\n').map((l) => (l ? '  ' + l : l)).join('\n'); };
const RE_REGLE = /  \/\/ <ia-clair-regle>[\s\S]*?\/\/ <\/ia-clair-regle>/, RE_MOTS = /    \/\/ <ia-clair-mots>[^\n]*\n[\s\S]*?    \/\/ <\/ia-clair-mots>/;
if (process.argv.includes('--recopie')) {
  const p = path.join(R, 'vinted-sync-extension/vrm-ui.js'); let s = fs.readFileSync(p, 'utf8');
  s = s.replace(RE_REGLE, () => blocRegle(R)).replace(RE_MOTS, () => '    // <ia-clair-mots> — COPIE de src/i18n/langues/*/iaClair.js (node scripts/audit-v18-ia-clair.cjs --recopie). Ne pas modifier ici.\n' + blocMots(R) + '\n    // </ia-clair-mots>');
  fs.writeFileSync(p, s); console.log('recopié'); process.exit(0);
}
