// L'arbre d'un profil du processeur (.cpuprofile), sans React ni les moments vides : temps total (propre) par appel, avec le début du code
// livré. Pour `vitesse-ressentie.cjs` (PROFIL=<dossier> ARBRE=<seuil ms>).
'use strict';
const fs = require('fs'), path = require('path');
function arbre(fichier, dist, seuil = 60, profondeur = 9) {
  const p = JSON.parse(fs.readFileSync(fichier, 'utf8')); const N = new Map(p.nodes.map((x) => [x.id, x])), par = new Map(); for (const x of p.nodes) for (const c of x.children || []) par.set(c, x.id);
  const src = {}; const lignes = (f) => { if (!(f in src)) { try { src[f] = fs.readFileSync(path.join(dist, 'assets', f), 'utf8').split('\n'); } catch (_) { src[f] = null; } } return src[f]; };
  const R = { k: '', t: 0, s: 0, c: new Map() }, propre = new Map(); p.samples.forEach((s, i) => propre.set(s, (propre.get(s) || 0) + (p.timeDeltas[i] || 0)));
  const saute = (x) => /^react-/.test(x.callFrame.url.split('/').pop()) || /^\((root|program|idle)/.test(x.callFrame.functionName);
  for (const [id, us] of propre) { const t = us / 1000, ch = []; if (N.get(id).callFrame.functionName === '(idle)') continue; for (let c = id; c != null; c = par.get(c)) { const x = N.get(c); if (!saute(x)) ch.push(x); } ch.reverse(); let r = R; r.t += t; const vus = new Set();
    for (const x of ch) { const f = x.callFrame, k = [f.url.split('/').pop(), f.lineNumber, f.columnNumber, f.functionName].join('|'); if (vus.has(k)) continue; vus.add(k); if (!r.c.has(k)) r.c.set(k, { k, t: 0, s: 0, c: new Map() }); r = r.c.get(k); r.t += t; } r.s += t; }
  const nom = (k) => { const [f, l, c, n] = k.split('|'); const L = f && lignes(f); return `${n || '~'} ${f.replace(/-[\w-]{8}\.js/, '')}:${+l + 1}:${c} ${L && L[+l] ? L[+l].substr(Math.max(0, +c - 14), 80).replace(/\s+/g, ' ') : ''}`; };
  const out = [`  ── ${path.basename(fichier)} : ${Math.round(R.t)} ms de travail (React seul : ${Math.round(R.s)})`]; const pr = (r, n) => { for (const x of [...r.c.values()].sort((a, b) => b.t - a.t)) { if (x.t < seuil || n > profondeur) continue; out.push('  ' + ' '.repeat(n) + Math.round(x.t) + (x.s > seuil / 2 ? `(${Math.round(x.s)})` : '') + ' ' + nom(x.k)); pr(x, n + 1); } }; pr(R, 0); return out.join('\n');
}
module.exports = { arbre };
