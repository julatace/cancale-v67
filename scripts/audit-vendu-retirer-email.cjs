#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : « VENDU SUR UN SITE ⇒ À RETIRER SUR LES AUTRES, DÈS L'E-MAIL » (18 déc. 2026, lot vendue-retirer-partout)
//   node scripts/audit-vendu-retirer-email.cjs [--prouve]
// Lance les deux bancs qui EXÉCUTENT la route des e-mails (api/email-inbound.js, §4.10) contre une fausse base et un faux
// Web Push — ils n'ouvrent aucun navigateur, d'où leur place parmi les audits (CI : scripts/lancer-audits.cjs) :
//   · scripts/bancs/vendu-retirer-email.cjs : la notification « Vendu : N° · article / à retirer sur … · vu par e-mail »,
//     la ligne `vrm_vendu_email`, la fusion de l'app (prouvée ⇒ `items`, vue par e-mail ⇒ `pasSurs`), le moteur de
//     l'extension (`rpPlan` : rien d'automatique sur un « pas sûr ») et la feuille ;
//   · scripts/bancs/double-vente-push.cjs : l'identité (titre, SKU orphelin, marqueur 013, pas su), une fois par vente.
// --prouve : chaque mutation des deux bancs DOIT rougir (§6.1).
// ═══════════════════════════════════════════════════════════════════════════
const { spawnSync } = require('child_process');
const path = require('path');
const B = path.join(__dirname, 'bancs');
const PROUVE = process.argv.includes('--prouve');
let ko = 0;
const lancer = (f, args = []) => {
  const r = spawnSync(process.execPath, [path.join(B, f), ...args], { encoding: 'utf8', timeout: 600000 });
  const sortie = String(r.stdout || '') + String(r.stderr || '');
  const fin = sortie.trim().split('\n').filter((l) => /contrôle\(s\) OK/.test(l)).pop() || '(pas de bilan)';
  return { code: r.status, fin, sortie };
};
for (const f of ['vendu-retirer-email.cjs', 'double-vente-push.cjs']) {
  const r = lancer(f);
  const ok = r.code === 0;
  if (!ok) { ko++; console.log(r.sortie.split('\n').filter((l) => /❌/.test(l)).join('\n')); }
  console.log(`${ok ? '✅' : '❌'} ${f} — ${r.fin}`);
}
if (PROUVE) {
  const MUTS = { 'vendu-retirer-email.cjs': ['prouve', 'lues', 'email', 'bilan', 'verifier', 'identite'], 'double-vente-push.cjs': ['titre', 'passu', 'dedup', 'lecture'] };
  for (const [f, ms] of Object.entries(MUTS)) for (const m of ms) {
    const r = lancer(f, ['--mutation=' + m]);
    const rouge = r.code === 1;
    if (!rouge) ko++;
    console.log(`${rouge ? '✅' : '❌'} ${f} --mutation=${m} ${rouge ? 'rougit' : 'NE ROUGIT PAS'} — ${r.fin}`);
  }
}
console.log(ko ? `❌ audit-vendu-retirer-email : ${ko} en échec` : '✅ audit-vendu-retirer-email : tout est vert');
process.exit(ko ? 1 : 0);
