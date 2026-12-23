'use strict';
// Retire les commentaires d'un code JavaScript par une LECTURE (chaînes, gabarits et expressions régulières sautés).
// Partagé par les audits qui cherchent une règle dans background.js (23 déc., train ext 15).
// (23 déc., train ext 15) Les commentaires retirés par une LECTURE du code (chaînes, gabarits et expressions régulières sautés) :
// l'ancien remplacement par motif prenait « /* » d'une chaîne (`https://*.vinted.${p}/*`) pour un début de commentaire et
// avalait des milliers de lignes de background.js.
const sansCommentaires = (s) => {
  let out = '', i = 0, prev = '';
  const n = s.length;
  while (i < n) {
    const c = s[i], d = s[i + 1];
    if (c === '/' && d === '*') { const j = s.indexOf('*/', i + 2); i = j < 0 ? n : j + 2; out += ' '; continue; }
    if (c === '/' && d === '/') { while (i < n && s[i] !== '\n') i++; continue; }
    if (c === '"' || c === "'" || c === '`') {
      const q = c; let j = i + 1, prof = 0;
      while (j < n) {
        const e = s[j];
        if (e === '\\') { j += 2; continue; }
        if (q === '`' && e === '$' && s[j + 1] === '{') { prof++; j += 2; continue; }
        if (q === '`' && prof > 0 && e === '}') { prof--; j++; continue; }
        if (e === q && prof === 0) { j++; break; }
        if (q !== '`' && e === '\n') break;
        j++;
      }
      out += s.slice(i, j); prev = q; i = j; continue;
    }
    if (c === '/' && (prev === '' || /[(,=:[!&|?{};+\-*%<>~^]/.test(prev) || /\b(return|typeof|case|in|of)$/.test(out.slice(-8)))) {
      let j = i + 1, classe = false;
      while (j < n && s[j] !== '\n') {
        const e = s[j];
        if (e === '\\') { j += 2; continue; }
        if (e === '[') classe = true; else if (e === ']') classe = false;
        else if (e === '/' && !classe) { j++; break; }
        j++;
      }
      while (j < n && /[a-z]/i.test(s[j])) j++;
      out += s.slice(i, j); prev = '/'; i = j; continue;
    }
    out += c; if (!/\s/.test(c)) prev = c; i++;
  }
  return out;
};
module.exports = { sansCommentaires };
