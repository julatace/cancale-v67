// À QUI VA LE TEMPS DU PROCESSEUR (1er janv., v19-vitesse) — un .cpuprofile lu avec les cartes de sources : par composant et par calcul ou effet
// (fichier:ligne d'origine), AVANT et APRÈS l'écran prêt ; puis les fonctions les plus chères en propre, avec qui les appelle.
'use strict';
const fs = require('fs'), path = require('path');
const { TraceMap, originalPositionFor } = require('@jridgewell/trace-mapping');
function inventaire(fichier, dist, pretMs, { n = 45, propres = 30, seulTaches = false } = {}) {
  const p = JSON.parse(fs.readFileSync(fichier, 'utf8')), N = new Map(p.nodes.map((x) => [x.id, x])), par = new Map(); for (const x of p.nodes) for (const c of x.children || []) par.set(c, x.id);
  const cartes = {}, src = {}, memo = new Map();
  const carte = (f) => { if (!(f in cartes)) { try { cartes[f] = new TraceMap(fs.readFileSync(path.join(dist, 'assets', f + '.map'), 'utf8')); } catch (_) { cartes[f] = null; } } return cartes[f]; };
  const texte = (s, l) => { const q = s.replace(/^.*?src\//, 'src/'); if (!(q in src)) { try { src[q] = fs.readFileSync(q, 'utf8').split('\n'); } catch (_) { src[q] = null; } } return src[q] && src[q][l - 1] ? src[q][l - 1].trim().slice(0, 110) : ''; };
  const ou = (x) => { if (memo.has(x.id)) return memo.get(x.id); const c = x.callFrame, f = (c.url || '').split('/').pop().split('?')[0]; let r; if (!f || c.lineNumber < 0) r = { react: false, natif: true, nom: c.functionName || '~', k: 'natif ' + (c.functionName || '~') }; else { const m = carte(f), o = m ? originalPositionFor(m, { line: c.lineNumber + 1, column: c.columnNumber }) : {}; const s = (o.source || f).replace(/^(\.\.\/)+/, '');
    r = { react: /react-dom|scheduler|node_modules\/react/.test(s) || /^react-/.test(f), enrobe: /poseEgale|calculParesseux/.test(s), k: o.source ? `${s.replace(/^.*src\//, '')}:${o.line}` : `${f.replace(/-[\w-]{8}\.js/, '')}:${c.functionName || '~'}`, nom: o.name || c.functionName || '~', ligne: o.source ? texte(s, o.line) : '' }; }
    memo.set(x.id, r); return r; };
  const G = new Map(), P = new Map(); let t = 0, total = [0, 0], react = [0, 0]; const DEC = 60;   // le profil part ~60 ms avant le doigt
  const pl = (M, k, q, ms, extra) => { let e = M.get(k); if (!e) M.set(k, e = { t: [0, 0], ...extra }); e.t[q] += ms; return e; };
  p.samples.forEach((s, i) => { const d = (p.timeDeltas[i] || 0) / 1000; t += d; const q = pretMs != null && t > pretMs + DEC ? 1 : 0; const f = N.get(s); if (!f || /^\((idle|program|root)\)$/.test(f.callFrame.functionName)) return; total[q] += d;
    const ch = []; for (let c = s; c != null; c = par.get(c)) ch.push(N.get(c)); ch.reverse(); const U = ch.map(ou).filter((x) => !x.react && !x.enrobe && !/^\(root/.test(x.nom)); if (!U.length) { react[q] += d; return; }
    const g = U.slice(0, 2).map((x) => x.k).join(' › '); pl(G, g, q, d, { ligne: (U[1] || U[0]).ligne || '' });
    const der = ou(f), app = [...U].reverse().find((x) => !x.natif); const k = der.natif ? der.nom + ' ← ' + (app ? app.k : '?') : der.k; pl(P, k, q, d, { ligne: der.natif ? (app && app.ligne) || '' : der.ligne }); });
  const R = (x) => Math.round(x); let out = [`  ═ ${path.basename(fichier)} · prêt ${R(pretMs || 0)} ms · travail avant ${R(total[0])}, après ${R(total[1])} · React seul ${R(react[0])}/${R(react[1])}`];
  for (const [titre, M, m] of [['PAR CALCUL OU EFFET (avant / après)', G, n], ['EN PROPRE', P, propres]]) { out.push('  ' + titre); for (const [k, e] of [...M.entries()].sort((a, b) => b[1].t[0] + b[1].t[1] - a[1].t[0] - a[1].t[1]).slice(0, m)) out.push(`    ${R(e.t[0])} / ${R(e.t[1])}  ${k}   ${e.ligne}`); }
  if (seulTaches) out = [out[0]];
  // LES PLUS LONGUES TÂCHES : suites d'échantillons occupés (un trou de plus de 3 ms d'attente coupe) ; qui les remplit.
  const T = []; let cur = null, tt = 0, creux = 0; p.samples.forEach((s, i) => { const d = (p.timeDeltas[i] || 0) / 1000; const f = N.get(s); const idle = !f || f.callFrame.functionName === '(idle)'; if (idle) { creux += d; if (creux > 3) cur = null; } else { creux = 0; if (!cur) { cur = { de: tt, ms: 0, g: new Map() }; T.push(cur); } cur.ms += d; const nomF = f.callFrame.functionName; let k = nomF === '(program)' ? 'navigateur (style, mise en page, peinture)' : ''; if (!k) { const ch = []; for (let c = s; c != null; c = par.get(c)) ch.push(N.get(c)); ch.reverse(); const U = ch.map(ou).filter((x) => !x.react && !x.enrobe && !/^\(root/.test(x.nom)); k = U.length ? U.slice(0, 2).map((x) => x.k).join(' › ') : 'React'; } cur.g.set(k, (cur.g.get(k) || 0) + d); } tt += d; });
  out.push('  LES PLUS LONGUES TÂCHES'); for (const x of T.sort((a, b) => b.ms - a.ms).slice(0, +(process.env.TACHES || 4))) { out.push(`    ${R(x.ms)} ms à +${R(x.de)}`); for (const [k, v] of [...x.g.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)) if (v > 15) out.push(`        ${R(v)}  ${k}`); }
  return out.join('\n'); }
module.exports = { inventaire };
