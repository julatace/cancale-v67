// ════════════════════════════════════════════════════════════════════════════
//  « ACHAT + 10 % » RETIRÉ (23 déc. 2026, décision de Julien) — RECOPIE + EXÉCUTÉ
//  (le corps des contrôles est plus bas ; `--recopie` recopie le bloc <plancher-prix-regle>)
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..');
const SRC_PL = path.join(RACINE, 'src', 'plancherPrix.js');
const BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const API = path.join(RACINE, 'api', '_lib', 'garde-prix-regle.js');
const RE_PL = /(\/\/ <plancher-prix-regle>[^\n]*\n)([\s\S]*?)(\/\/ <\/plancher-prix-regle>)/;
const blocPl = (s) => { const m = /\/\/ <plancher-prix-regle>\n([\s\S]*?)\/\/ <\/plancher-prix-regle>/.exec(s); return m ? m[1] : null; };
const blocDe = (s) => { const m = RE_PL.exec(s); return m ? m[2] : null; };
if (process.argv.includes('--recopie')) {
  const b = blocPl(fs.readFileSync(SRC_PL, 'utf8'));
  if (!b) { console.error('bloc <plancher-prix-regle> introuvable'); process.exit(1); }
  for (const f of [BG, API]) {
    const s = fs.readFileSync(f, 'utf8');
    if (!RE_PL.test(s)) { console.error('marqueurs absents : ' + f); process.exit(1); }
    fs.writeFileSync(f, s.replace(RE_PL, (_, a, __, c) => a + b + c));
    console.log('recopié : ' + path.relative(RACINE, f));
  }
  process.exit(0);
}
