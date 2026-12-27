#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LES PAYS VINTED, UNE SEULE LISTE (23 déc., décision de Julien : « Oui, pays en euros »)
//  La source : `VINTED_PAYS_EURO` (et `VINTED_PAYS_HORS_EURO`, dits « pas pris en charge ») dans
//  vinted-sync-extension/background.js. Ce script RECOPIE la liste — jamais à la main — partout où un domaine Vinted
//  est reconnu :
//   · chaque filtre d'adresse `vinted\.(fr|com|it|de|…)` des scripts de l'extension (fond, page, panneau, fenêtre) ;
//   · le manifeste : `host_permissions` et chaque bloc `content_scripts` qui sert vinted.fr ;
//   · la base Orion approuvée nommément (scripts/tests/orion-base-validee.py) ;
//   · les deux règles de l'app qui reconnaissent une adresse Vinted (src/favorisVinted.js, src/tesDonnees.js).
//   · le serveur (api/_lib/pays-vinted.js : relier un compte, renouveler, lire).
//  Les règles des e-mails et des liens collés (tous pays, pour LIRE un identifiant) ne sont pas touchées.
//  `node scripts/pays-vinted.cjs` écrit ; `--verifie` : rouge si une copie diffère de la source (rien n'est écrit).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const EXT = path.join(R, 'vinted-sync-extension');

function source(bg) {
  const m = /const VINTED_PAYS_EURO = \[([^\]]*)\];/.exec(bg);
  if (!m) throw new Error('background.js : VINTED_PAYS_EURO introuvable');
  const euro = [...m[1].matchAll(/'([a-z.]+)'/g)].map((x) => x[1]);
  return { euro, tous: ['fr', 'com', 'it', 'de', ...euro] };
}
const esc = (t) => t.replace(/\./g, '\\.');
// Un filtre `vinted\.(…)` qui sert vinted.fr ET vinted.de (une liste de pays, pas `(?:net|fr|com)`) : réécrit sur la liste.
const RE_ALT = /vinted\\\.\((\?:)?([a-z|\\.]+)\)/g;
function recopierFiltres(t, tous) {
  return t.replace(RE_ALT, (tout, nc, corps) => {
    const alts = corps.split('|');
    if (!alts.includes('fr') || !alts.includes('de')) return tout;
    // `net` (les images) reste à SA place : en tête, en queue, ou juste après `de`.
    const l = tous.map(esc);
    if (alts.includes('net')) { if (alts[0] === 'net') l.unshift('net'); else if (alts[alts.length - 1] === 'net') l.push('net'); else l.splice(l.indexOf('de') + 1, 0, 'net'); }
    return `vinted\\.(${nc || ''}${l.join('|')})`;
  });
}
function recopierManifeste(txt, tous) {
  const m = JSON.parse(txt);
  const vint = (h) => /^https:\/\/\*\.vinted\.[a-z.]+\/\*$/.test(h) && h !== 'https://*.vinted.net/*';
  const liste = tous.map((p) => `https://*.vinted.${p}/*`);
  const refaire = (l) => { const i = l.findIndex(vint); if (i < 0) return l; const reste = l.filter((h) => !vint(h)); reste.splice(i, 0, ...liste); return reste; };
  m.host_permissions = refaire(m.host_permissions || []);
  for (const cs of m.content_scripts || []) if ((cs.matches || []).includes('https://*.vinted.fr/*')) cs.matches = refaire(cs.matches);
  return JSON.stringify(m, null, 2) + '\n';
}
function recopierOrion(t, euro) {
  return t.replace(/(VINTED_EURO = \[f'https:\/\/\*\.vinted\.\{d\}\/\*' for d in \()([^)]*)(\)\])/, (_, a, __, c) => a + euro.map((p) => `'${p}'`).join(', ') + c);
}

function plan() {
  const bg = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');
  const { euro, tous } = source(bg);
  const out = [];
  for (const f of fs.readdirSync(EXT).filter((x) => x.endsWith('.js') && !x.endsWith('.min.js'))) {
    const p = path.join(EXT, f), t = fs.readFileSync(p, 'utf8'); out.push([p, t, recopierFiltres(t, tous)]);
  }
  { const p = path.join(EXT, 'manifest.json'), t = fs.readFileSync(p, 'utf8'); out.push([p, t, recopierManifeste(t, tous)]); }
  { const p = path.join(R, 'scripts', 'tests', 'orion-base-validee.py'); if (fs.existsSync(p)) { const t = fs.readFileSync(p, 'utf8'); out.push([p, t, recopierOrion(t, euro)]); } }
  for (const f of ['favorisVinted.js', 'tesDonnees.js']) { const p = path.join(R, 'src', f); if (fs.existsSync(p)) { const t = fs.readFileSync(p, 'utf8'); out.push([p, t, recopierFiltres(t, tous)]); } }
  // v18 (27 déc.) : la liste du serveur (api/_lib/pays-vinted.js), pour relier, renouveler et lire dans le pays du compte.
  { const p = path.join(R, 'api', '_lib', 'pays-vinted.js'); if (fs.existsSync(p)) { const t = fs.readFileSync(p, 'utf8'); out.push([p, t, t.replace(/(PAYS_VINTED = Object\.freeze\(\[)[^\]]*(\]\))/, (_, a, c) => a + tous.map((x) => `'${x}'`).join(', ') + c)]); } }
  return { euro, tous, out };
}
module.exports = { source, recopierFiltres, recopierManifeste, recopierOrion, plan };
if (require.main === module) {
  const { tous, out } = plan();
  const diff = out.filter(([, a, b]) => a !== b);
  if (process.argv.includes('--verifie')) {
    if (diff.length) { console.error('✗ pays-vinted : copie différente de la source dans\n  - ' + diff.map(([p]) => path.relative(R, p)).join('\n  - ') + '\n  (node scripts/pays-vinted.cjs)'); process.exit(1); }
    console.log(`✓ pays-vinted : ${tous.length} domaines, une seule liste (${out.length} fichiers relus)`);
  } else {
    for (const [p, , b] of diff) fs.writeFileSync(p, b);
    console.log(`✓ pays-vinted : ${diff.length} fichier(s) recopié(s) — ${tous.join(', ')}`);
  }
}
