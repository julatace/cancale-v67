#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE MOTEUR DE L'EXTENSION TIENT SUR LA DURÉE (12 déc., lot extension-robuste)
//      node scripts/audit-extension-robuste.cjs [--src background.js] [--prouve]
//
//  Le VRAI background.js est EXÉCUTÉ dans `_fond-vm.cjs` :
//   R1  le relais par la boîte du stockage (`demandeParStockage`, quand aucun content.js n'a reçu la demande) :
//       · sans réponse, l'écouteur `chrome.storage.onChanged` se RETIRE (avant : posé pour toujours, un de plus à
//         chaque relais muet, chacun relu à chaque écriture du stockage) et la demande rend « pas de réponse » ;
//       · avec la réponse de CET onglet : rendue, écouteur retiré (rien ne change) ;
//   R2  le quota du jour du cycle de vie (`vrmCycleJour`) est daté au jour de PARIS, comme son créneau
//       (avant : jour UTC — le quota de la veille courait jusqu'à 1 h / 2 h) ;
//   R3  le stockage ne se remplit pas : droit `unlimitedStorage` ; le mémo des empreintes (`vrmEmpreintesMemo`, une
//       entrée toutes les 45 s, jamais élaguée) ne garde que les essais de moins de 24 h — les seuls qui décident ;
//  --prouve : chaque garde réaffaiblie dans une copie du fond ⇒ l'audit DOIT devenir rouge.
//  Aucune donnée réelle (dépôt public) : tout est inventé.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const SRC = cheminSource(process.argv);
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`  ${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? ' — ' + JSON.stringify(d) : ''}`); };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

function fondCompte() {
  const F = faireFond({ src: SRC });
  const oc = F.ctx.chrome.storage.onChanged;
  const add = oc.addListener, rem = oc.removeListener;
  F.ecoutes = new Set();
  oc.addListener = function (f) { F.ecoutes.add(f); return add.call(this, f); };
  oc.removeListener = function (f) { F.ecoutes.delete(f); return rem.call(this, f); };
  return F;
}
// Aucun content.js n'a reçu la demande : Chrome pose `lastError` (« Receiving end does not exist »).
function sansDestinataire(F) {
  F.ctx.chrome.tabs.sendMessage = (id, m, cb) => {
    F.ctx.chrome.runtime.lastError = { message: 'Could not establish connection. Receiving end does not exist.' };
    try { cb(undefined); } finally { F.ctx.chrome.runtime.lastError = null; }
  };
}

(async () => {
  console.log('R1 — le relais par la boîte du stockage ne laisse aucun écouteur derrière lui');
  {
    const F = fondCompte(); sansDestinataire(F);
    await pause(30);
    const avant = F.ecoutes.size;
    const reps = await Promise.all([1, 2, 3].map(() => F.ctx.fetchParLaPage(7, '/api/v2/inexistant', {})));
    await pause(30);
    dit(reps.every((r) => r && !r.ok), 'R1 sans réponse : la demande rend « pas de réponse »', reps.map((r) => r && r.status));
    dit(F.ecoutes.size === avant, 'R1 sans réponse : aucun écouteur du stockage ne reste posé (3 relais muets)', { avant, apres: F.ecoutes.size });
  }
  {
    const F = fondCompte(); sansDestinataire(F);
    // Ici le temps n'est pas comprimé à 2 ms : les délais de 20 s et plus valent 300 ms, la réponse arrive avant.
    F.ctx.setTimeout = (fn, ms) => setTimeout(fn, (ms || 0) >= 20000 ? 300 : Math.min(ms || 0, 2));
    await pause(30);
    const avant = F.ecoutes.size;
    // Le content.js de l'onglet 7 lit la demande dans la boîte et répond par la boîte.
    F.ctx.chrome.storage.onChanged.addListener(function relais(ch) {
      const req = ch && ch.vrmPageReq && ch.vrmPageReq.newValue;
      if (!req || req.vrm !== 'fetchPage') return;
      F.ctx.chrome.storage.onChanged.removeListener(relais);
      F.ctx.chrome.storage.local.set({ vrmPageRep: { id: req.id, tab: 7, status: 200, ok: true, text: '{"ok":1}' } });
    });
    const r = await F.ctx.fetchParLaPage(7, '/api/v2/ok', {});
    await pause(10);
    dit(r && r.status === 200, 'R1 avec la réponse de CET onglet : elle est rendue', r);
    dit(F.ecoutes.size === avant, 'R1 avec réponse : l’écouteur est retiré', { avant, apres: F.ecoutes.size });
  }

  console.log('R2 — le quota du jour du cycle de vie est daté au jour de Paris');
  {
    const F = faireFond({ src: SRC }); const vm = require('vm');
    const src = fs.readFileSync(SRC, 'utf8').replace(/\/\/[^\n]*/g, '');
    const corps = (/async function cycleVieUnCompte[\s\S]*?\n}\n/.exec(src) || /const jourCle = [^\n]*/.exec(src) || [''])[0];
    const m = /const jourCle = ([^;\n]+);/.exec(corps);
    dit(!!m, 'R2 la clé du jour du cycle est trouvée');
    if (m) {
      // 23 h 30 UTC le 12 déc. = 0 h 30 le 13 à Paris : le quota est celui du 13.
      const t = Date.parse('2026-12-12T23:30:00Z');
      let v = null; try { v = vm.runInContext('(function (t) { return ' + m[1] + '; })', F.ctx)(t); } catch (e) { v = 'a levé : ' + e.message; }
      dit(v === '2026-12-13', 'R2 0 h 30 à Paris compte pour le jour de Paris (pas celui d’UTC)', v);
    }
  }

  console.log('R3 — le stockage de l’extension ne se remplit pas');
  {
    const man = JSON.parse(fs.readFileSync(path.join(path.dirname(SRC), 'manifest.json'), 'utf8'));
    dit((man.permissions || []).includes('unlimitedStorage'), 'R3 droit `unlimitedStorage` : plus de plafond de 10 Mo (aucun avertissement à l’installation sous Chrome)', man.permissions);
    const F = faireFond({ src: SRC });
    const el = F.ctx.elaguerMemoEmpreintes;
    dit(typeof el === 'function', 'R3 le mémo des empreintes a son élagage');
    if (typeof el === 'function') {
      const t = Date.parse('2026-12-12T12:00:00Z'), J = 86400000;
      const memo = {}; for (let i = 0; i < 5000; i++) memo['111|' + (7200000000 + i) + '|https://images.exemple.test/p' + i + '.jpg'] = t - 2 * J;
      memo['111|1|recent'] = t - 3600e3; memo['111|2|tout-juste'] = t - J + 1000; memo['111|3|abime'] = 'x';
      el(memo, t);
      const k = Object.keys(memo).sort();
      dit(k.join(',') === '111|1|recent,111|2|tout-juste', 'R3 les essais de moins de 24 h restent (ils décident), les plus vieux et les illisibles sortent', k.slice(0, 5));
    }
    const src = fs.readFileSync(SRC, 'utf8').replace(/\/\/[^\n]*/g, '');
    dit(/elaguerMemoEmpreintes\(memo, t\);\s*memo\[cle\] = Date\.now\(\);\s*try \{ await chrome\.storage\.local\.set\(\{ \[EMPREINTES_MEMO\]/.test(src), 'R3 l’élagage passe avant CHAQUE écriture du mémo des empreintes');
  }

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  if (process.argv.includes('--prouve')) {
    const s = fs.readFileSync(SRC, 'utf8');
    const MUT = [
      ['R1 écouteur jamais retiré sans réponse', "    minuteur = setTimeout(() => { detacher(); fin(null); }, PAGE_BOITE_MS);\n", ''],
      ['R3 mémo jamais élagué', '  elaguerMemoEmpreintes(memo, t);\n  memo[cle] = Date.now();', '  memo[cle] = Date.now();'],
      ['R3 élagage qui garde tout', 'if (!Number.isFinite(v) || t - v >= EMPREINTES_RETRY_MS) delete memo[c];', 'if (!Number.isFinite(v) && t - v >= EMPREINTES_RETRY_MS) delete memo[c];'],
      ['R2 jour UTC', 'const jourCle = secuParis(t).jour;', 'const jourCle = new Date(t).toISOString().slice(0, 10);'],
    ];
    let tenu = 0;
    for (const [nom, a, b] of MUT) {
      if (!s.includes(a)) { console.log(`  ❌ mutation introuvable : ${nom}`); continue; }
      const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'robuste-')), 'background.js');
      fs.writeFileSync(f, s.replace(a, b));
      let rouge = false; try { execFileSync('node', [__filename, '--src', f], { stdio: 'pipe' }); } catch (_) { rouge = true; }
      console.log(`  ${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`);
      if (rouge) tenu++;
    }
    process.exit(ko || tenu !== MUT.length ? 1 : 0);
  }
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
