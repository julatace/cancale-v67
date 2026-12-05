#!/usr/bin/env node
// ── audit-garde-bancs — AUCUN BANC NE JOINT LA VRAIE BASE, ET CELA SE PROUVE (4 déc., erreurs de prod) ──
// Mesuré dans les journaux de la PRODUCTION (1er–2 déc.) : 86 PATCH `app_data?id=eq.main` et 28 GET `presence_*`
// (401, jeton de banc) venus de `http://localhost:10032…10044` — les bancs WebKit de la CI. Tous refusés, mais les
// bancs n'étaient pas isolés (racine §6 règle 3). La garde (`scripts/bancs/_garde-reseau.cjs`) arrête toute requête
// non servie vers `*.supabase.co` / `vrm.center`, la NOTE, et rend le banc ROUGE en nommant l'URL. Mais elle n'était
// posée que par `NODE_OPTIONS` (lancer-bancs, lancer-audits, workflows) ou `_porte-banc.cjs` : 82 bancs lancés
// directement (`node scripts/bancs/x.cjs`) ouvraient un navigateur SANS garde.
// Ce que cet audit exige :
//   G1 (statique) chaque banc qui ouvre un navigateur charge la garde LUI-MÊME (directement ou par un module de banc
//      qui la charge : `_porte-banc.cjs`, `_navigateur.cjs`…) — la liste des fautifs est nommée ;
//   G2 (exécuté, vrai Chromium, et WebKit s'il est installé) une requête de la page vers la base, NON servie par le
//      banc ⇒ le processus du banc sort en ROUGE et nomme l'URL ; servie par une route du banc ⇒ vert ;
//   G3 la garde réaffaiblie (rien noté) ⇒ G2 rougit (prouvé par `--prouve`).
//   node scripts/audit-garde-bancs.cjs             le dépôt
//   node scripts/audit-garde-bancs.cjs --prouve    chaque mutation doit rougir
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const BANCS = path.join(RACINE, 'scripts', 'bancs');
const GARDE = path.join(BANCS, '_garde-reseau.cjs');

const MUTATIONS = {
  // Un banc qui ne charge plus la garde lui-même.
  'banc-sans-garde': { banc: true },
  // La garde qui refuse sans rien noter : le banc resterait vert.
  'garde-muette': { garde: ["(r) => { noter('production', r.request().url());", '(r) => {'] },
  // La garde qui ne rend plus le processus rouge.
  'garde-sans-rouge': { garde: ['    process.exitCode = 1;\n    try { process.reallyExit(1); } catch (_) {}', ''] },
};
const arg = process.argv.slice(2);
const mut = (arg.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (arg.includes('--prouve')) {
  let ok = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: Object.assign({}, process.env, { NODE_OPTIONS: '' }) });
    const rouges = ((r.stdout || '').match(/^❌/gm) || []).length;
    console.log(`${r.status !== 0 && rouges ? '✅' : '❌'} mutation « ${m} » : ${rouges} rouge(s)`);
    if (r.status !== 0 && rouges) ok++;
  }
  console.log(`\n${ok}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(ok === Object.keys(MUTATIONS).length ? 0 : 1);
}
const M = mut ? MUTATIONS[mut] : null;
if (mut && !M) { console.log('mutation inconnue'); process.exit(2); }

let ko = 0, n = 0;
const dit = (c, msg, det) => { n++; if (c) console.log('✅ ' + msg); else { ko++; console.log('❌ ' + msg + (det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 600) : '')); } };

// ── G1 : chaque banc qui ouvre un navigateur charge la garde (transitivement, par les modules du dossier).
const fichiers = fs.readdirSync(BANCS).filter((f) => f.endsWith('.cjs'));
const src = {};
for (const f of fichiers) { try { src[f] = fs.readFileSync(path.join(BANCS, f), 'utf8').replace(/^\s*\/\/.*$/gm, ''); } catch (_) { /* lien cassé */ } }
const lance = (f) => /\.(launch|launchPersistentContext)\s*\(/.test(src[f]) || /\blancer\s*\(/.test(src[f]);
const bancs = fichiers.filter((f) => src[f] !== undefined && !f.startsWith('_') && lance(f));
if (M && M.banc) {
  const cible = bancs.find((f) => /require\('\.\/_garde-reseau\.cjs'\);/.test(src[f]));
  src[cible] = src[cible].replace(/require\('\.\/_garde-reseau\.cjs'\);/g, '');
}
const deps = (f) => [...src[f].matchAll(/require\(\s*['"]\.\/([^'"]+?)(?:\.cjs)?['"]\s*\)/g)].map((m) => m[1] + '.cjs').filter((x) => src[x] !== undefined);
const memo = new Map();
const garde = (f, pile = new Set()) => {
  if (memo.has(f)) return memo.get(f);
  if (f === '_garde-reseau.cjs') return true;
  if (pile.has(f)) return false;
  pile.add(f);
  const r = deps(f).some((d) => garde(d, pile));
  pile.delete(f);
  memo.set(f, r);
  return r;
};
const sans = bancs.filter((f) => !garde(f));
dit(bancs.length > 100, `G1 ${bancs.length} bancs ouvrent un navigateur (le relevé lit bien le dossier)`);
dit(!sans.length, 'G1 chaque banc qui ouvre un navigateur charge la garde réseau LUI-MÊME', `${sans.length} sans garde : ${sans.join(' ')}`);

// ── G2 : la garde EXÉCUTÉE dans un vrai navigateur.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'garde-bancs-'));
let gardeSrc = fs.readFileSync(GARDE, 'utf8');
if (M && M.garde) {
  if (!gardeSrc.includes(M.garde[0])) { console.log('❌ ancre de mutation introuvable : ' + mut); process.exit(1); }
  gardeSrc = gardeSrc.split(M.garde[0]).join(M.garde[1]);
}
gardeSrc = gardeSrc.split("require('./_faux-turnstile.cjs')").join(`require(${JSON.stringify(path.join(BANCS, '_faux-turnstile.cjs'))})`)
  .split("require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'))").join(`require(${JSON.stringify(path.join(RACINE, 'node_modules', 'playwright'))})`);
const fGarde = path.join(dir, '_garde-reseau.cjs');
fs.writeFileSync(fGarde, gardeSrc);
const URL_BASE = 'https://lgonxzrzjcqthjtbdpzo.supabase.co/rest/v1/app_data?id=eq.main&owner=eq.banc-garde';
const fBanc = path.join(dir, 'banc.cjs');
fs.writeFileSync(fBanc, `'use strict';
require(${JSON.stringify(fGarde)});
const http = require('http');
const pw = require(${JSON.stringify(path.join(RACINE, 'node_modules', 'playwright'))});
(async () => {
  const moteur = process.env.MOTEUR, servie = process.env.SERVIE === '1';
  const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<!doctype html><title>banc</title>'); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const opts = moteur === 'chromium' ? { executablePath: process.env.CHROMIUM || undefined, args: ['--no-sandbox'] } : {};
  const b = await pw[moteur].launch(opts);
  const ctx = await b.newContext();
  const page = await ctx.newPage();
  if (servie) await page.route('**/*.supabase.co/**', (r) => r.fulfill({ status: 200, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, body: '[]' }));
  await page.goto('http://127.0.0.1:' + srv.address().port + '/');
  const r = await page.evaluate(async (u) => { try { const x = await fetch(u, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: '{}' }); return 'statut ' + x.status; } catch (e) { return 'refusée'; } }, ${JSON.stringify(URL_BASE)});
  console.log('PAGE ' + r);
  await b.close(); srv.close();
})().catch((e) => { console.log('LANCEMENT ' + e.message.split('\\n')[0]); process.exit(3); });
`);
const CHROMIUM = process.env.VRM_CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : '');
const jouer = (moteur, servie) => spawnSync(process.execPath, [fBanc], { encoding: 'utf8', timeout: 90000,
  env: Object.assign({}, process.env, { NODE_OPTIONS: '', MOTEUR: moteur, SERVIE: servie ? '1' : '0', CHROMIUM }) });
const moteurs = ['chromium'];
try { const wk = require(path.join(RACINE, 'node_modules', 'playwright')).webkit.executablePath(); if (wk && fs.existsSync(wk)) moteurs.push('webkit'); } catch (_) {}
for (const moteur of moteurs) {
  const a = jouer(moteur, false);
  const sortie = (a.stdout || '') + (a.stderr || '');
  if (a.status === 3 || /LANCEMENT /.test(sortie)) { dit(moteur !== 'chromium', `G2 ${moteur} : le navigateur ne se lance pas ici`, sortie); continue; }
  dit(/PAGE refusée/.test(sortie), `G2 ${moteur} : la requête non servie vers la base n’aboutit pas`, sortie);
  dit(a.status === 1 && /garde réseau/.test(sortie) && sortie.includes('supabase.co/rest/v1/app_data?id=eq.main'), `G2 ${moteur} : le banc sort ROUGE et nomme l’URL`, { code: a.status, sortie });
  const b = jouer(moteur, true);
  const s2 = (b.stdout || '') + (b.stderr || '');
  dit(b.status === 0 && /PAGE statut 200/.test(s2) && !/garde réseau/.test(s2), `G2 ${moteur} : servie par la route du banc ⇒ vert, rien noté`, { code: b.status, sortie: s2 });
}
try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
console.log(`\n${n - ko}/${n} contrôles verts.`);
process.exit(ko ? 1 : 0);
