// ════════════════════════════════════════════════════════════════════════════
//  « N12 » EST UN N° (revue stock, 29 déc.) — les modèles de numérotation permettent une série N, NO, NUM… : la recherche
//  du Stock et `numeroVoisin` (src/stockV2/casesV4.js, EXÉCUTÉE) jugent d'abord le texte tapé tel quel ; « n », « no »,
//  « num » ne s'ôtent que devant un chiffre et seulement si aucun article ne porte le N° tapé (§5 : jamais l'article d'à côté).
//  --mutation : l'ancienne règle (préfixe toujours ôté) remise sur une COPIE ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
async function juger(fichier, stock) {
  const M = await import(pathToFileURL(fichier).href + '?t=' + Math.random());
  const pb = []; const ok = (c, m) => { if (!c) pb.push(m); };
  const S = (l) => { const s = new Set(l); return (k) => s.has(k); };
  ok(M.numeroVoisin('N12', S(['N12', 'B12'])) === null, '« N12 » qui existe : jamais « B12 » proposé à sa place');
  ok(M.numeroVoisin('n12', S(['B12'])) === 'B12', '« n12 » sans série N : le préfixe s’ôte, « B12 » proposé');
  ok(M.numeroVoisin('n° 7', S(['B7'])) === 'B7' && M.numeroVoisin('#7', S(['B7'])) === 'B7', '« n° 7 » et « #7 » : le préfixe s’ôte toujours');
  ok(M.numeroVoisin('B7', S(['7'])) === '7', '« B7 » ⇒ « 7 » (archive)');
  ok(/const brutConnu = /.test(stock) && /brutConnu \? brutQ :/.test(stock), 'la recherche du Stock juge le texte tapé tel quel d’abord');
  ok(!/replace\(\/\^\(numero\|num\|no\|n°\|n\|#\)\\\.\?\\s\*\(\?=\\w\*\\d\)\/, ''\)/.test(stock), 'la recherche du Stock n’ôte plus « n » devant une lettre');
  return pb;
}
(async () => {
  const src = path.join(RACINE, 'src', 'stockV2', 'casesV4.js');
  const stock = fs.readFileSync(path.join(RACINE, 'src', 'ecrans', 'Stock.jsx'), 'utf8');
  if (process.argv.includes('--mutation')) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rns-'));
    fs.mkdirSync(path.join(tmp, 'stockV2')); for (const f of fs.readdirSync(path.join(RACINE, 'src'))) if (/\.js$/.test(f)) fs.copyFileSync(path.join(RACINE, 'src', f), path.join(tmp, f));
    for (const f of fs.readdirSync(path.join(RACINE, 'src', 'stockV2'))) if (/\.js$/.test(f)) fs.copyFileSync(path.join(RACINE, 'src', 'stockV2', f), path.join(tmp, 'stockV2', f));
    const p = path.join(tmp, 'stockV2', 'casesV4.js'); let s = fs.readFileSync(p, 'utf8');
    const m = s.replace(/const t = \(typeof existe === 'function'[^\n]*/, "const t = t0.replace(/^(?:NUMERO|NUM|NO|N°|N|#)\\.?\\s*(?=[A-Z]*\\d)/, '').replace(/[\\s\\-_.]/g, '');");
    if (m === s) { console.error('❌ mutation introuvable'); process.exit(1); }
    fs.writeFileSync(p, m);
    const pb = await juger(p, stock); fs.rmSync(tmp, { recursive: true, force: true });
    if (!pb.length) { console.error('❌ mutation : l’ancienne règle reste verte'); process.exit(1); }
    console.log(`✅ mutation : l’ancienne règle ⇒ ${pb.length} rouge(s)`); return;
  }
  const pb = await juger(src, stock);
  if (pb.length) { pb.forEach((x) => console.error('❌ ' + x)); process.exit(1); }
  console.log('✅ audit-recherche-numero-serie : « N12 » est jugé comme un N°, le préfixe ne s’ôte que devant un chiffre');
})().catch((e) => { console.error('❌ ' + (e && e.stack || e)); process.exit(1); });
