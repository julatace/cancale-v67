// Le source du panneau tel que la page le reçoit (31 déc., `badgecss`) : vrm-badge-css.js — les feuilles du panneau OUVERT,
// fichier du panneau (FICHIERS_PANNEAU) — puis vrm-badge.js. Un banc qui injecte vrm-badge.js seul aurait un panneau sans
// ses feuilles. Une extension d'avant (sans vrm-badge-css.js) ⇒ vrm-badge.js seul, comme avant.
'use strict';
const fs = require('fs'), path = require('path');
module.exports = function sourceBadge(ext, badge) {
  const b = badge != null ? badge : fs.readFileSync(path.join(ext, 'vrm-badge.js'), 'utf8');
  const f = path.join(ext, 'vrm-badge-css.js');
  return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') + '\n;\n' + b : b;
};
