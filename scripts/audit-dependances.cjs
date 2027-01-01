// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « ALERTE DE VULNÉRABILITÉ DES DÉPENDANCES » (29 déc., lot dépendances)
//
//  Le dépôt est PUBLIC et l'app est payante : un paquet de production vulnérable
//  doit se VOIR sur la PR, et sa mise à jour arriver sans qu'on y pense.
//
//  D1. .github/dependabot.yml : écosystème npm à la racine, chaque semaine,
//      mises à jour GROUPÉES (production, développement), un groupe pour les
//      mises à jour de SÉCURITÉ, jamais une version majeure en PR automatique.
//  D2. verifier.yml (pull_request) : un job lance scripts/ci-npm-audit.cjs, sans
//      `npm ci` ni secret ; il est NON BLOQUANT (continue-on-error) — au début.
//  D3. scripts/ci-npm-audit.cjs : la commande est `npm audit --omit=dev
//      --audit-level=high` ; sa VRAIE `analyser`, exécutée sur la forme réelle
//      de `npm audit --json` : un avis critical/high ⇒ signalé, un moderate ⇒
//      non, une sortie illisible ou une erreur du registre ⇒ « pas su » (null),
//      jamais « rien » ; le script rend 1 et ANNOTE (::warning) un avis grave.
//
//  Mutations (§6.1) : --mutation=dev       `--omit=dev` retiré ⇒ ROUGE
//                     --mutation=niveau    `high` retiré des graves ⇒ ROUGE
//                     --mutation=pasu      une erreur du registre lue comme « rien » ⇒ ROUGE
//                     --mutation=securite  le groupe de sécurité retiré ⇒ ROUGE
//                     --mutation=job       le job retiré de verifier.yml ⇒ ROUGE
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0, n = 0;
const dit = (bon, quoi, detail) => { n++; if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`); };
const MUTATIONS = {
  dev: ['scripts/ci-npm-audit.cjs', "'--omit=dev', ", ''],
  niveau: ['scripts/ci-npm-audit.cjs', "new Set(['high', 'critical'])", "new Set(['critical'])"],
  pasu: ['scripts/ci-npm-audit.cjs', "j.error || !j.vulnerabilities || !j.metadata) return null;", "false) return null; j.vulnerabilities = j.vulnerabilities || {}; j.metadata = j.metadata || {};"],
  securite: ['.github/dependabot.yml', 'applies-to: security-updates', 'applies-to: version-updates'],
  job: ['.github/workflows/verifier.yml', 'run: node scripts/ci-npm-audit.cjs', 'run: echo rien'],
};
if (MUT && !MUTATIONS[MUT]) { console.error('mutation inconnue : ' + MUT); process.exit(2); }
function lire(rel) {
  const p = path.join(RACINE, rel);
  if (!fs.existsSync(p)) return null;
  let t = fs.readFileSync(p, 'utf8');
  const m = MUTATIONS[MUT];
  if (m && m[0] === rel) { if (!t.includes(m[1])) { console.error(`mutation ${MUT} : texte introuvable`); process.exit(2); } t = t.split(m[1]).join(m[2]); }
  return t;
}
const sansCommentaires = (t) => t.split('\n').map((l) => l.replace(/(^|\s)#.*$/, '')).filter((l) => l.trim()).join('\n');

// ── D1
console.log('── D1. .github/dependabot.yml');
const dbBrut = lire('.github/dependabot.yml');
dit(dbBrut !== null, '.github/dependabot.yml existe');
const db = sansCommentaires(dbBrut || '');
dit(/^version:\s*2\s*$/m.test(db), 'version: 2');
dit(/package-ecosystem:\s*"?npm"?/.test(db), 'écosystème npm');
dit(/directory:\s*"?\/"?\s*$/m.test(db), 'à la racine (directory: /)');
dit(/schedule:\s*\n\s+interval:\s*"?weekly"?/.test(db), 'chaque semaine (interval: weekly)');
const groupes = (db.match(/\n\s+groups:\s*\n([\s\S]*?)(?=\n\s{4}\w[\w-]*:\s*(\n|$)|$)/) || [, ''])[1];
dit(/applies-to:\s*security-updates/.test(groupes), 'un groupe pour les mises à jour de sécurité (applies-to: security-updates)');
dit(/applies-to:\s*version-updates/.test(groupes) && /dependency-type:\s*production/.test(groupes),
  'les mises à jour de production sont groupées');
dit(/dependency-name:\s*"\*"\s*\n\s+update-types:\s*\n\s+-\s*version-update:semver-major/.test(db),
  'jamais une version majeure en PR automatique (ignore semver-major)');

// ── D2
console.log('── D2. verifier.yml : le job npm audit, non bloquant');
const wf = lire('.github/workflows/verifier.yml') || '';
const wfs = sansCommentaires(wf);
dit(/^on:\s*\n\s+pull_request:/m.test(wfs), 'verifier.yml se lance sur pull_request');
const jobs = wfs.split(/\n(?=  [a-z][\w-]*:\s*\n)/);
const job = jobs.find((b) => /run:\s*node scripts\/ci-npm-audit\.cjs\s*$/m.test(b)) || '';
dit(!!job, 'un job lance `node scripts/ci-npm-audit.cjs`');
dit(/^    continue-on-error:\s*true\s*$/m.test(job), 'le job est non bloquant au début (continue-on-error: true)');
dit(!/npm ci|npm install|secrets\./.test(job), 'sans npm ci ni secret (le lockfile suffit)');

// ── D3
console.log('── D3. scripts/ci-npm-audit.cjs : la vraie `analyser`, exécutée');
const src = lire('scripts/ci-npm-audit.cjs');
dit(src !== null, 'scripts/ci-npm-audit.cjs existe');
let mod = null;
if (src) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-dep-'));
  const f = path.join(tmp, 'ci-npm-audit.cjs');
  fs.writeFileSync(f, src);
  try { mod = require(f); } catch (e) { dit(false, 'le script se charge', e.message); }
  const cmd = mod ? mod.COMMANDE.join(' ') : '';
  dit(/(^| )--omit=dev( |$)/.test(cmd), 'la commande omet les dépendances de développement (--omit=dev)', cmd);
  dit(/(^| )--audit-level=high( |$)/.test(cmd), 'au niveau high (--audit-level=high)');
  dit(/(^| )--json( |$)/.test(cmd), 'rapport lu en JSON');
  // Forme RÉELLE de `npm audit --json` (npm 10, 29 déc. : l'avis vite relevé sur ce dépôt, données publiques).
  const avis = (nom, severity, extra = {}) => ({ name: nom, severity, isDirect: true,
    via: [{ source: 1253286, name: nom, dependency: nom, title: `${nom}: avis de test`, url: 'https://github.com/advisories/GHSA-xxxx-xxxx-xxxx', severity, range: '<9.9.9' }],
    effects: [], range: '1.0.0 - 9.9.8', nodes: [`node_modules/${nom}`], fixAvailable: true, ...extra });
  const rapport = (vulns) => JSON.stringify({ auditReportVersion: 2, vulnerabilities: vulns,
    metadata: { vulnerabilities: { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: Object.keys(vulns).length }, dependencies: { prod: 73, dev: 0, optional: 0, peer: 0, peerOptional: 0, total: 73 } } });
  if (mod) {
    const r1 = mod.analyser(rapport({ vite: avis('vite', 'critical'), web: avis('web-push', 'high', { fixAvailable: { name: 'web-push', version: '3.6.8', isSemVerMajor: false } }), semver: avis('semver', 'moderate') }));
    dit(r1 && r1.graves.map((g) => g.nom).sort().join(',') === 'vite,web', 'critical ET high signalés, moderate écarté', r1 && r1.graves.map((g) => `${g.nom}:${g.gravite}`).join(' '));
    dit(r1 && /web-push@3\.6\.8/.test((r1.graves.find((g) => g.nom === 'web') || {}).correctif || ''), 'le correctif proposé est nommé (paquet@version)');
    const r0 = mod.analyser(rapport({}));
    dit(r0 && r0.graves.length === 0, 'aucun avis ⇒ rien de signalé (valeur lue, pas null)');
    dit(mod.analyser('') === null, 'sortie vide ⇒ « pas su » (null), pas « rien »');
    dit(mod.analyser('{"error":{"code":"ENOTFOUND","summary":"registre injoignable"}}') === null,
      'erreur du registre ⇒ « pas su » (null), pas « rien »');
    dit(mod.analyser('<html>') === null, 'sortie non JSON ⇒ « pas su »');
    // Le script entier : il ANNOTE et rend 1 sur un avis grave, 0 sur un rapport propre.
    const fx = path.join(tmp, 'grave.json'); fs.writeFileSync(fx, rapport({ vite: avis('vite', 'critical') }));
    const fp = path.join(tmp, 'propre.json'); fs.writeFileSync(fp, rapport({}));
    const env = { ...process.env, GITHUB_ACTIONS: 'true', GITHUB_STEP_SUMMARY: path.join(tmp, 'resume.md') };
    const g = spawnSync(process.execPath, [f, fx], { encoding: 'utf8', env });
    dit(g.status === 1 && /^::warning file=package-lock\.json,title=[^\n]*vite[^\n]*::/m.test(g.stdout), 'avis grave ⇒ annotation ::warning visible et code 1', `code ${g.status}`);
    const p = spawnSync(process.execPath, [f, fp], { encoding: 'utf8', env });
    dit(p.status === 0 && !/::warning/.test(p.stdout), 'rapport propre ⇒ code 0, aucune annotation');
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log(`\n${n - ko}/${n} vérifications au vert${ko ? ` — ${ko} ROUGE(S)` : ''}`);
process.exit(ko ? 1 : 0);
