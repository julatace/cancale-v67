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

// (1er janv. 2027, v21) TOUT ce que Chrome charge sur vinted.fr, dans SON ordre : les fichiers du manifeste (vrm-ui, vrm-mots, vrm-publier,
// vrm-accueil…), ceux du panneau à la demande juste avant vrm-badge.js, puis la suite. `sauf` : des fichiers que le banc ne veut pas.
// Sans eux, l'Accueil sort vide et les cartes sans leur feuille : un panneau que personne n'a.
module.exports.tout = function toutLePanneau(ext, sauf = []) {
  const lire = (f) => { const p = path.join(ext, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''; };
  const mf = JSON.parse(lire('manifest.json')), m = /const FICHIERS_PANNEAU = (\[[^\]]*\])/.exec(lire('background.js'));
  const page = [].concat(...(mf.content_scripts || []).filter((c) => c.run_at === 'document_idle' && (c.matches || []).some((x) => /vinted\.fr/.test(x))).map((c) => c.js));
  const b = page.indexOf('vrm-badge.js'), ordre = page.slice(0, b).concat(m ? JSON.parse(m[1]) : [], page.slice(b));
  return Array.from(new Set(ordre)).filter((x) => x !== 'vinted-capture.js' && !sauf.includes(x)).map(lire).filter(Boolean);
};
// Le même, en UN texte pour un harnais qui n'injecte qu'un script : chaque fichier garde SON <script>, comme dans Chrome.
module.exports.toutEnUn = (ext, sauf) => `for (const x of ${JSON.stringify(module.exports.tout(ext, sauf))}) { const e = document.createElement('script'); e.textContent = x; document.documentElement.appendChild(e); }`;
