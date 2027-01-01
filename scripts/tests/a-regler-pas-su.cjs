#!/usr/bin/env node
// (31 déc., v20) Base injoignable : « À régler » ne dit jamais « 0 ». EXÉCUTE src/aRegler.js. node scripts/tests/a-regler-pas-su.cjs
const path = require('path'), { buildSync } = require('esbuild');
const R = path.join(__dirname, '..', '..'); const m = new Map();
global.localStorage = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
const js = buildSync({ entryPoints: [path.join(R, 'src/aRegler.js')], bundle: true, write: false, format: 'cjs', platform: 'node', external: ['react'] }).outputFiles[0].text;
const M = { exports: {} }; new Function('module', 'exports', 'require', js)(M, M.exports, require);
let ko = 0; const dit = (ok, t) => { console.log((ok ? '  ok ' : '  ❌ ') + t); if (!ok) ko++; };
const T = Date.now(), { publierARegler: p, lireARegler: l } = M.exports;
p(4, T); dit(l(T)?.n === 4, 'un nombre publié se lit');
p(undefined, T); dit(l(T)?.n === 4, 'lecture en cours : le nombre d’avant reste');
p(null, T); dit(l(T) === null, 'pas pu lire : plus de nombre (« — »)');
p(0, T); dit(l(T)?.n === 0, 'vérifié et rien à régler : 0');
const src = require('fs').readFileSync(path.join(R, 'src/ToutVaBien.jsx'), 'utf8');
dit(/PublierARegler n=\{nTout \? nTout : ton === 'passu' \? null/.test(src), '« Tout va bien ? » publie « pas su » quand il n’a pas pu lire');
process.exit(ko ? 1 : 0);
