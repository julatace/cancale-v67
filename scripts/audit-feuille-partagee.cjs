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
  // 7. Safari : arrivée n'est pas appliquée (src/feuillesEnRoute.js `guetFeuilles`, exécuté tel quel avec un faux document).
  const src = fs.readFileSync(path.join(RACINE, 'src/feuillesEnRoute.js'), 'utf8');
  const guet = new Function(src.slice(src.indexOf('export function guetFeuilles'), src.indexOf('const retenues =')).replace('export ', '') + '\nreturn guetFeuilles;')();
  const page = (...noms) => { const ec = { load: new Set(), error: new Set() }, L = Object.fromEntries(noms.map((n) => [n, { rel: 'stylesheet', media: '', sheet: null }]));
    return { L, doc: { querySelectorAll: () => Object.values(L), addEventListener: (n, f) => ec[n].add(f), removeEventListener: (n, f) => ec[n].delete(f) },
      finit: (l, n) => { if (n === 'load') l.sheet = {}; for (const f of [...ec[n]]) f({ target: l }); } }; };
  const suivi = (p) => { const e = { tenue: false }; if (p) p.then(() => { e.tenue = true; }); return e; };
  const APPLE = 'Apple Computer, Inc.';
  for (const fin of ['load', 'error']) { const p = page('vitrine', 'autre'), g = guet(p.doc, APPLE); p.finit(p.L.vitrine, 'load'); const r = g(), e = suivi(r); await tours();
    const avant = !!r && !e.tenue; p.finit(p.L.autre, fin); await tours(); dit(avant && e.tenue && g() === null, `Safari : la feuille arrivée attend l'autre (${fin === 'load' ? 'arrivée' : 'en échec'}), puis plus rien n'attend`); }
  { const p = page('vitrine', 'autre'), g = guet(p.doc, 'Google Inc.'); p.finit(p.L.vitrine, 'load'); dit(g() === null, 'Chrome : aucune attente de plus'); }
  { const p = page('app'), g = guet(p.doc, APPLE); p.finit(p.L.app, 'load'); p.L.autre = { rel: 'stylesheet', media: '', sheet: null }; dit(g() === null, 'Safari : une feuille déjà appliquée n\'attend pas la suivante'); }
  { const p = page('vitrine', 'autre'); p.L.autre.media = 'not all'; const g = guet(p.doc, APPLE); p.finit(p.L.vitrine, 'load'); dit(g() === null, 'Safari : une feuille préchargée éteinte ne retient rien'); }
  { const p = page('vitrine', 'autre'), g = guet(p.doc, APPLE, 30); p.finit(p.L.vitrine, 'load'); const e = suivi(g()); await new Promise((r) => setTimeout(r, 60)); dit(e.tenue && g() === null, 'Safari : une feuille qui n\'arrive jamais ne bloque pas l\'écran (borne)'); }
  dit(/const r = retenues\(\); return r \? r\.then\(\(\) => valeur\) : valeur;/.test(src), 'chaque morceau passe par ce guet (`apresFeuilles`)');
  let dite = false; try { corriger('autre chose'); } catch (_) { dite = true; } dit(dite, 'un chargeur de Vite différent arrête la construction');
  dit(/\n  plugins: \[[^\n]*\bfeuillePartagee\(\),/.test(fs.readFileSync(path.join(RACINE, 'vite.config.js'), 'utf8')), 'vite.config.js pose la correction');
  console.log(ko ? `❌ audit-feuille-partagee : ${ko} défaut(s)` : '✅ audit-feuille-partagee'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack)); process.exit(1); });
