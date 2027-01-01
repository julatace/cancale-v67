// DEUX MORCEAUX, UNE MÊME FEUILLE : LE SECOND ATTEND AUSSI QU'ELLE ARRIVE (1er janv. 2027)
// Le vrai chargeur de Vite (lu dans node_modules, comme à la construction), exécuté avec un faux document : 1. sans la correction, le second
// morceau se rend avant la feuille (le défaut existe : la correction sert encore) ; 2. avec elle, aucun avant l'arrivée ; 3. les deux après ;
// 4. feuille en échec : le second se rend quand même ; 5. demandée plus tard : aucune attente ; 6. la construction pose bien la correction.
// Usage : node scripts/audit-feuille-partagee.cjs
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..'), { corriger } = require('./_feuille-partagee.cjs');
let ko = 0; const dit = (c, m) => { if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}`); };
const dossier = path.join(path.dirname(require.resolve('vite/package.json')), 'dist/node/chunks');
const source = fs.readdirSync(dossier).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(dossier, f), 'utf8')).find((t) => t.includes('function preload(baseModule'));
const d = source.indexOf('function preload(baseModule'), brut = source.slice(d, source.indexOf('\n}', d) + 2);
const tours = () => new Promise((r) => setTimeout(r, 10));
function monde(code) {
  const liens = [];
  const document = { getElementsByTagName: () => [], querySelector: () => null, head: { appendChild: (l) => liens.push(l) },
    createElement: () => { const e = {}; return { addEventListener: (n, f) => { e[n] = f; }, dire: (n) => e[n] && e[n](new Error('banc')), setAttribute() {} }; } };
  const window = { dispatchEvent: () => {} };
  const preload = new Function('document', 'window', 'Event', `const scriptRel = 'modulepreload', seen = {}, assetsURL = (x) => x;\n${code.replace(/__VITE_IS_MODERN__/g, 'true')}\nreturn preload;`)(document, window, class { constructor() { this.defaultPrevented = false; } });
  const un = (nom, rendus) => preload(() => Promise.resolve(nom), ['/assets/Achats.css']).then(() => rendus.push(nom), () => rendus.push(nom + ' en échec'));
  return { liens, un };
}
(async () => {
  { const m = monde(brut), r = []; m.un('A', r); m.un('B', r); await tours(); dit(r.join() === 'B', `Vite seul : le second morceau n'attend pas la feuille (${r.join() || 'rien'})`); }
  const code = corriger(brut);
  { const m = monde(code), r = []; m.un('A', r); m.un('B', r); await tours(); dit(!r.length && m.liens.length === 1, 'corrigé : aucun des deux ne se rend avant la feuille, demandée une fois');
    m.liens[0].dire('load'); await tours(); dit(r.sort().join() === 'A,B', 'la feuille arrivée : les deux se rendent'); m.un('C', r); await tours(); dit(r.includes('C'), 'demandée plus tard : aucune attente'); }
  { const m = monde(code), r = []; m.un('A', r); m.un('B', r); await tours(); m.liens[0].dire('error'); await tours(); dit(r.includes('B') && r.includes('A en échec'), 'la feuille en échec : le second se rend sans elle, comme avant'); }
  let dite = false; try { corriger('autre chose'); } catch (_) { dite = true; } dit(dite, 'un chargeur de Vite différent arrête la construction');
  dit(/\n  plugins: \[[^\n]*\bfeuillePartagee\(\),/.test(fs.readFileSync(path.join(RACINE, 'vite.config.js'), 'utf8')), 'vite.config.js pose la correction');
  console.log(ko ? `❌ audit-feuille-partagee : ${ko} défaut(s)` : '✅ audit-feuille-partagee'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack)); process.exit(1); });
