// ════════════════════════════════════════════════════════════════════════════
//  POURQUOI LE MOTEUR SE REDESSINE (31 déc., v19-vitesse) — sonde de mesure, posée par `vitesse-ressentie.cjs CAUSES=1`.
//  Le crochet des outils de React (aucun code de l'app changé) : à chaque validation, chaque `Comptabilite` / `AppCoeur`
//  VRAIMENT rendu (drapeau PerformedWork d'un fiber neuf) dit ce qui a changé depuis son rendu d'avant : ses états (rang du
//  crochet + aperçu), ses propriétés, ses contextes ; rien de tout ça ⇒ « parent ». Et ses calculs mémorisés refaits, dont
//  ceux repartis alors que TOUTES leurs entrées ont le même CONTENU (une identité neuve : le mémo à réparer).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
function crochet() {
  const N = new Set(['Comptabilite', 'AppCoeur']), der = new WeakMap(), J = window.__causes = [];
  const egal = (a, b, p) => { let reste = 4000; const e = (x, y, d) => { if (Object.is(x, y)) return true; if (--reste < 0 || d > 7 || !x || !y || typeof x !== 'object' || typeof y !== 'object') return false; if (x.$$typeof || y.$$typeof || Array.isArray(x) !== Array.isArray(y)) return false;
    if (x instanceof Map || x instanceof Set) { if (!y.entries || x.size !== y.size) return false; const i = x.entries(), j = y.entries(); for (let u = i.next(), v = j.next(); !u.done; u = i.next(), v = j.next()) if (v.done || !e(u.value[0], v.value[0], d + 1) || !e(u.value[1], v.value[1], d + 1)) return false; return true; }
    const k = Object.keys(x); if (k.length !== Object.keys(y).length) return false; for (const c of k) if (!e(x[c], y[c], d + 1)) return false; return true; }; try { return e(a, b, 0); } catch (_) { return false; } };
  const vue = (v, d = 0) => { if (v === null || typeof v !== 'object') return typeof v === 'function' ? 'fn' : String(typeof v === 'string' ? JSON.stringify(v.slice(0, 30)) : v); if (v instanceof Map || v instanceof Set) return v.constructor.name + '(' + v.size + ')'; if (Array.isArray(v)) return '[' + v.length + (d < 1 && v.length ? ' × ' + vue(v[0], d + 1) : '') + ']'; const k = Object.keys(v); return '{' + k.length + ':' + k.slice(0, d ? 5 : 9).map((c) => c + (d ? '' : '=' + (v[c] && typeof v[c] === 'object' ? (Array.isArray(v[c]) ? '[' + v[c].length + ']' : '{}') : String(v[c]).slice(0, 14)))).join(',') + '}'; };
  const comparer = (f, a) => { const r = { etats: [], props: [], ctx: 0, memos: 0, memosPourRien: [] };
    for (const k of new Set([...Object.keys(f.memoizedProps || {}), ...Object.keys(a.memoizedProps || {})])) { const x = f.memoizedProps[k], y = a.memoizedProps[k]; if (!Object.is(x, y)) r.props.push(k + (typeof x === 'function' ? '(fn)' : egal(x, y) ? '(même contenu)' : '')); }
    let h = f.memoizedState, g = a.memoizedState, i = 0;
    while (h && g) { const x = h.memoizedState, y = g.memoizedState;
      if (!Object.is(x, y)) { if (h.queue) r.etats.push(i + ' ' + (egal(x, y) ? '(même contenu) ' : '') + vue(y).slice(0, 60) + ' → ' + vue(x).slice(0, 170));
        else if (Array.isArray(x) && x.length === 2 && Array.isArray(x[1]) && Array.isArray(y) && Array.isArray(y[1])) { r.memos++; const dif = x[1].map((v, n) => (Object.is(v, y[1][n]) ? null : n)).filter((n) => n != null);
          if (dif.length && dif.every((n) => typeof x[1][n] !== 'function' && egal(x[1][n], y[1][n]))) r.memosPourRien.push(i + '/' + dif.map((n) => vue(x[1][n], 1)).join('+').slice(0, 120)); } }
      h = h.next; g = g.next; i++; }
    let c = f.dependencies && f.dependencies.firstContext, d = a.dependencies && a.dependencies.firstContext; while (c && d) { if (!Object.is(c.memoizedValue, d.memoizedValue)) r.ctx++; c = c.next; d = d.next; }
    return r; };
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = { supportsFiber: true, renderers: new Map(), inject() { return 1; }, onScheduleFiberRoot() {}, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {}, checkDCE() {},
    onCommitFiberRoot(_i, root) { const t = performance.now(); const pile = [root.current]; let n = 0; const lot = [];
      while (pile.length && n++ < 300000) { const f = pile.pop(); if (f.child) pile.push(f.child); if (f.sibling) pile.push(f.sibling); if (typeof f.type !== 'function' || !N.has(f.type.displayName || f.type.name)) continue;
        const a = f.alternate; const vuF = der.get(f) || (a && der.get(a)); if (vuF && vuF.f === f) continue; const rec = { f }; der.set(f, rec); if (a) der.set(a, rec); if (!(f.flags & 1)) continue;
        const p = f.memoizedProps || {}; const nom = (f.type.displayName || f.type.name) + (p.only ? ':' + p.only : '') + (p.colisDans ? ':colis' : '') + (p.retraitsOutils ? ':outils' : '');
        lot.push(a ? { nom, ...comparer(f, a) } : { nom, montage: true }); }
      if (lot.length) J.push({ t, lot }); } };
}
function bilan(J, detail) {
  const M = new Map(); for (const c of J) for (const x of c.lot) { const m = M.get(x.nom) || { n: 0, mont: 0, parent: 0, memos: 0, etats: new Map(), props: new Map(), ctx: 0, rien: new Map() }; M.set(x.nom, m); m.n++; if (x.montage) { m.mont++; continue; }
    const pl = (T, k) => T.set(k, (T.get(k) || 0) + 1); m.memos += x.memos; for (const e of x.etats) pl(m.etats, e.split(' ')[0]); for (const p of x.props) pl(m.props, p); if (x.ctx) m.ctx++; for (const r of x.memosPourRien) pl(m.rien, r); if (!x.etats.length && !x.ctx) m.parent++; }
  const tri = (T, n) => [...T.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k}×${v}`).join(' · '); const o = [`${J.length} validations`];
  for (const [k, m] of M) { o.push(`${k} : ${m.n} rendus (${m.mont} montages, ${m.parent} sans état ni contexte à lui) · ${m.memos} calculs refaits`); if (m.props.size) o.push('   propriétés neuves : ' + tri(m.props, 14)); if (m.ctx) o.push('   contexte ' + m.ctx); o.push('   états : ' + tri(m.etats, 30)); if (m.rien.size) o.push('   refaits aux entrées de même contenu : ' + tri(m.rien, 14)); }
  if (detail && J.length) { const t0 = J[0].t; for (const c of J) for (const x of c.lot) if (x.nom !== 'AppCoeur' || detail > 1) { o.push(` +${Math.round(c.t - t0)} ${x.nom} ${x.montage ? 'MONTAGE' : `mémos ${x.memos}${x.props.length ? ' · props ' + x.props.join(',') : ''}${x.ctx ? ' · contexte' : ''}`}`); for (const e of x.etats || []) o.push('        ' + e); } }
  return o; }
module.exports = { crochet, bilan };
