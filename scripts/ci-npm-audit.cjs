#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  ALERTE DE VULNÉRABILITÉ DES DÉPENDANCES DE PRODUCTION (29 déc., lot dépendances)
//  Lance `npm audit --omit=dev --audit-level=high` (les paquets livrés dans
//  l'app et les fonctions api/, pas les outils de construction) et rend chaque
//  avis « high » ou « critical » en ANNOTATION visible sur la PR
//  (::warning, le job est non bloquant au début : .github/workflows/verifier.yml,
//  job « dependances », continue-on-error).
//  « Pas su » ne vaut pas « oui » : un audit illisible (registre injoignable,
//  sortie non JSON) est dit, et rend 1 comme un avis trouvé.
//    node scripts/ci-npm-audit.cjs            # lance npm audit
//    node scripts/ci-npm-audit.cjs rapport.json   # relit une sortie --json (bancs)
//  Rend 0 si aucun avis high/critical, 1 sinon. N'écrit rien dans le dépôt.
//  Garde : scripts/audit-dependances.cjs.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const RACINE = path.resolve(__dirname, '..');
const COMMANDE = ['audit', '--omit=dev', '--audit-level=high', '--json'];
const GRAVES = new Set(['high', 'critical']);
const DANS_CI = !!process.env.GITHUB_ACTIONS;

function annoter(niveau, titre, texte) {
  const propre = (s) => String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
  if (DANS_CI) console.log(`::${niveau} file=package-lock.json,title=${propre(titre).replace(/[,:]/g, ' ')}::${propre(texte)}`);
  else console.log(`[${niveau}] ${titre} — ${texte}`);
}

function resume(lignes) {
  if (process.env.GITHUB_STEP_SUMMARY) {
    try { fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lignes.join('\n') + '\n'); } catch {}
  }
}

function lireSortie() {
  if (process.argv[2]) return fs.readFileSync(path.resolve(process.argv[2]), 'utf8');
  const r = spawnSync('npm', COMMANDE, { cwd: RACINE, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return r.stdout || '';
}

// Rend { graves: [{nom, gravite, plage, avis, correctif}], total } ou null (pas su).
function analyser(brut) {
  let j;
  try { j = JSON.parse(brut); } catch { return null; }
  if (!j || typeof j !== 'object' || j.error || !j.vulnerabilities || !j.metadata) return null;
  const graves = [];
  for (const [nom, v] of Object.entries(j.vulnerabilities)) {
    if (!v || !GRAVES.has(v.severity)) continue;
    const avis = (v.via || []).filter((x) => x && typeof x === 'object').map((x) => `${x.title || '?'} ${x.url || ''}`.trim());
    const correctif = v.fixAvailable === true ? 'npm audit fix'
      : (v.fixAvailable && typeof v.fixAvailable === 'object') ? `${v.fixAvailable.name}@${v.fixAvailable.version}${v.fixAvailable.isSemVerMajor ? ' (majeure)' : ''}`
      : 'aucun correctif publié';
    graves.push({ nom, gravite: v.severity, plage: v.range || '?', avis, correctif });
  }
  const m = j.metadata.vulnerabilities || {};
  return { graves, total: m.total ?? null };
}

function main() {
  const res = analyser(lireSortie());
  if (res === null) {
    annoter('warning', 'npm audit illisible', 'npm audit --omit=dev n’a pas rendu de rapport lisible (registre injoignable ?) : pas su, à relancer.');
    resume(['### Dépendances de production', '', '— pas su : npm audit illisible.']);
    return 1;
  }
  if (!res.graves.length) {
    console.log(`npm audit --omit=dev : aucun avis high/critical (${res.total ?? '—'} avis au total, toutes gravités).`);
    resume(['### Dépendances de production', '', 'Aucun avis high ou critical.']);
    return 0;
  }
  for (const g of res.graves) {
    annoter('warning', `Dépendance vulnérable ${g.nom} (${g.gravite})`,
      `${g.nom} ${g.plage} : ${g.avis.join(' ; ') || 'avis transitif'}. Correctif : ${g.correctif}.`);
  }
  resume(['### Dépendances de production', '', `${res.graves.length} avis high/critical :`, '',
    ...res.graves.map((g) => `- **${g.nom}** (${g.gravite}, ${g.plage}) — correctif : ${g.correctif}`)]);
  console.log(`npm audit --omit=dev : ${res.graves.length} avis high/critical.`);
  return 1;
}

if (require.main === module) process.exit(main());
module.exports = { analyser, COMMANDE };
