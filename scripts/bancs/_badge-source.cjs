// Le source du panneau tel que la page le reçoit : les fichiers du panneau à la demande (FICHIERS_PANNEAU du fond : feuilles, pages,
// gestion…), puis vrm-badge.js. Un banc qui injecte vrm-badge.js seul juge un panneau sans ses feuilles, que personne n'a.
// (31 déc., `badgecss`) seulement vrm-badge-css.js ; (1er janv. 2027) `BANC_COMPLET=1` ou `complet` : tous les fichiers. Une extension
// d'avant (sans ces fichiers) ⇒ ce qu'elle a.
'use strict';
const fs = require('fs'), path = require('path');
module.exports = function sourceBadge(ext, badge, complet = process.env.BANC_COMPLET === '1') {
  const lire = (f) => { const p = path.join(ext, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''; };
  const b = badge != null ? badge : lire('vrm-badge.js');
  const m = complet && /const FICHIERS_PANNEAU = (\[[^\]]*\])/.exec(lire('background.js'));
  return (m ? JSON.parse(m[1]) : ['vrm-badge-css.js']).map(lire).filter(Boolean).concat(b).join('\n;\n');
};
