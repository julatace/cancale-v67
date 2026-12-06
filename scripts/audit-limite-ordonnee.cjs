// ════════════════════════════════════════════════════════════════════════════
//  AUDIT : UNE LECTURE BORNÉE (`limit=N`) D'UNE FAMILLE EST ORDONNÉE (30 nov., lot fiabilite-donnees)
//  node scripts/audit-limite-ordonnee.cjs [--prouve]
//
//  Sans `order=`, PostgREST rend les lignes dans l'ordre PHYSIQUE de la table (celui que Postgres veut) ; `limit=N`
//  coupe alors N lignes AU HASARD. Mesuré dans le code le 30 nov. : les présences des navigateurs (`presence_*`,
//  `limit=20`), les extensions du compte (`ext_appareil_*`, `limit=30`, deux écrans), l'observation Vinted
//  (`observation_vinted_*`, `limit=20`) et les e-mails pas compris (`email_inconnu_*`, `limit=200`) : aucune de ces
//  lignes n'est jamais effacée, la famille grossit, et la plus récente (l'ordinateur ALLUMÉ, l'extension d'hier) pouvait
//  manquer — « aucun ordinateur allumé », « à installer », alors que tout tournait (une demi-liste prise pour entière,
//  CLAUDE.md §4.1 et §4.5).
//  RÈGLE : dans src/, tout texte de requête qui lit une FAMILLE (`id=like.`) avec `limit=N` (N > 1) porte un `order=`
//  (les plus récentes d'abord). `limit=1` (existe-t-il ?) n'est pas concerné ; `lireTout` pagine et ordonne lui-même.
//  `--prouve` : sur origin/main (git archive) l'audit doit ROUGIR.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ICI = path.join(__dirname, '..');
const R = process.env.AUDIT_RACINE || ICI;

function fichiers(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'i18n') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...fichiers(p));
    else if (/\.(js|jsx|mjs)$/.test(e.name)) out.push(p);
  }
  return out;
}

const fautes = [];
let vus = 0;
for (const f of fichiers(path.join(R, 'src'))) {
  const t = fs.readFileSync(f, 'utf8');
  // Les textes de requête : un littéral (', ", `) qui contient `id=like.` — lu jusqu'à son guillemet de fin.
  const re = /(['"`])((?:(?!\1)[^\\\n]|\\.)*?id=like\.(?:(?!\1)[^\\\n]|\\.)*)\1/g;
  let m;
  while ((m = re.exec(t))) {
    const q = m[2];
    const lim = /[?&]limit=(\d+|\$\{[^}]+\})/.exec(q);
    if (!lim) continue;
    if (lim[1] === '1') continue;
    vus++;
    if (/[?&]order=/.test(q)) continue;
    const ligne = t.slice(0, m.index).split('\n').length;
    fautes.push(`${path.relative(R, f)}:${ligne}  ${q.slice(0, 110)}`);
  }
}

const ok = vus > 0 && fautes.length === 0;
console.log(`${vus > 0 ? '✅' : '❌'} ${vus} lecture(s) bornée(s) d'une famille trouvée(s) dans src/ (l'audit voit quelque chose)`);
console.log(`${fautes.length === 0 ? '✅' : '❌'} chaque lecture bornée porte un ordre (sinon N lignes au hasard)`);
for (const x of fautes) console.log('   · ' + x);

if (process.argv.includes('--prouve')) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-limite-'));
  cp.execSync(`git -C "${ICI}" archive origin/main src | tar -x -C "${tmp}"`);
  const r = cp.spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: tmp }, encoding: 'utf8' });
  fs.rmSync(tmp, { recursive: true, force: true });
  const rouge = r.status !== 0;
  console.log(`${rouge ? '✅' : '❌'} sur origin/main l'audit rougit (${((r.stdout || '').match(/^ {3}· /gm) || []).length} lecture(s) sans ordre)`);
  if (!rouge) process.exit(1);
}
process.exit(ok ? 0 : 1);
