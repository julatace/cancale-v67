// ════════════════════════════════════════════════════════════════════════════
//  LA RACINE DU DÉPÔT RESTE PROPRE (22 déc. 2026, corrections de l'audit complet, C4)
//
//  Le dépôt est PUBLIC. L'audit du 22 déc. a trouvé à la racine deux fichiers de travail oubliés : une capture de
//  débogage et un essai ponctuel. Une capture à la racine peut montrer une vraie donnée ; un essai oublié n'est relu
//  par personne. Ici :
//   R1  aucune image à la racine (une capture se range dans `docs/`, un visuel de l'app dans `public/`) — sauf celles
//       nommées dans `IMAGES_PERMISES` (une décision à part) ;
//   R2  aucun fichier de travail à la racine : essai (`*probe*`, `essai*`, `tmp*`, `dbg*`), sortie (`*.out`, `*.log`) ;
//   R3  la règle juge bien quelque chose (au moins un fichier lu à la racine).
//  Fichiers SUIVIS par git (`git ls-files`) ; hors d'un dépôt git (arbre d'avant, `AUDIT_RACINE`), les fichiers présents.
//  `--prouve` : chaque mutation (règle affaiblie) doit rougir. Lancer : node scripts/audit-racine-propre.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');

const IMAGES = /\.(png|jpe?g|gif|webp|avif|heic|bmp|tiff?)$/i;
// `achat_qr.png` : traité à part (décision en cours, hors de ce lot) — à retirer d'ici le jour où il part.
const IMAGES_PERMISES = new Set(['achat_qr.png']);
const TRAVAIL = [/probe/i, /^dbg/i, /^essai/i, /^tmp/i, /\.out$/i, /\.log$/i];

function fichiersRacine(r) {
  const g = spawnSync('git', ['-C', r, 'ls-files'], { encoding: 'utf8' });
  if (g.status === 0 && fs.existsSync(path.join(r, '.git'))) return g.stdout.split('\n').filter((f) => f && !f.includes('/'));
  return fs.readdirSync(r, { withFileTypes: true }).filter((d) => d.isFile()).map((d) => d.name);
}

if (process.argv.includes('--prouve')) {
  // Chaque mutation : une copie de CE fichier, la règle affaiblie, lancée sur une racine qui porte un fichier interdit.
  const MUT = {
    'images toutes permises': ['const IMAGES = /\\.(png|jpe?g|gif|webp|avif|heic|bmp|tiff?)$/i;', 'const IMAGES = /^$/;', 'capture.png'],
    'essais permis': ["const TRAVAIL = [/probe/i, /^dbg/i, /^essai/i, /^tmp/i, /\\.out$/i, /\\.log$/i];", 'const TRAVAIL = [];', '.colisprobe.cjs'],
  };
  let ok = 0;
  const src = fs.readFileSync(__filename, 'utf8');
  for (const [nom, [de, vers, fichier]] of Object.entries(MUT)) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-racine-'));
    if (!src.includes(de)) { console.log(`❌ mutation « ${nom} » : ancre introuvable`); continue; }
    fs.writeFileSync(path.join(t, 'audit.cjs'), src.replace(de, vers));
    fs.writeFileSync(path.join(t, 'package.json'), '{}');
    fs.writeFileSync(path.join(t, fichier), 'banc');
    // Sans la mutation, le même arbre est ROUGE (la règle voit le fichier).
    const avant = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t }, encoding: 'utf8' });
    const r = spawnSync(process.execPath, [path.join(t, 'audit.cjs')], { env: { ...process.env, AUDIT_RACINE: t }, encoding: 'utf8' });
    const attrapee = avant.status !== 0 && r.status === 0;
    console.log(`${attrapee ? '✅' : '❌'} mutation « ${nom} » : règle entière ${avant.status !== 0 ? 'rouge' : 'VERTE'} sur « ${fichier} », affaiblie ${r.status === 0 ? 'verte (la règle seule le voyait)' : 'rouge'}`);
    if (attrapee) ok++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  const n = Object.keys(MUT).length;
  console.log(`\n${ok === n ? '✅' : '❌'} ${ok}/${n} mutations attrapées`);
  process.exit(ok === n ? 0 : 1);
}

let ok = 0, ko = 0;
const vrai = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${d ? ' — ' + d : ''}`); };
const f = fichiersRacine(R);
const images = f.filter((x) => IMAGES.test(x) && !IMAGES_PERMISES.has(x));
vrai(!images.length, 'R1 aucune image à la racine (captures dans docs/, visuels dans public/)', images.join(', ') || 'aucune');
const travail = f.filter((x) => TRAVAIL.some((re) => re.test(x)));
vrai(!travail.length, 'R2 aucun fichier de travail oublié à la racine (essai, débogage, sortie)', travail.join(', ') || 'aucun');
vrai(f.length > 0, 'R3 la racine a bien été lue', `${f.length} fichier(s)`);
console.log(`\n${ko ? '❌' : '✅'} ${ok}/${ok + ko} contrôles`);
process.exit(ko ? 1 : 0);
