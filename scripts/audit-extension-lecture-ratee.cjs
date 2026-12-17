#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT — EXTENSION : UNE LECTURE RATÉE DE chrome.storage N'ÉCRIT RIEN (17 déc., ext. 5.688, revue F2 et F3)
//   node scripts/audit-extension-lecture-ratee.cjs [--src <background.js>]
// Exécute le VRAI background.js (scripts/_fond-vm.cjs), `chrome.storage.local.get` rendu en panne à la demande :
//   F2  le registre des commandes prises à distance (`vrmDistVus`) n'est jamais réécrit après une lecture ratée
//       (`finirDist`, `viderDistIssues`) — sinon une commande déjà prise (prix, offre) est REJOUÉE ;
//   F3  la liste des retours d'action (`vrmRetours`) : lecture ratée ⇒ rien d'écrit (`publierRetour`, `retourVu`) ;
//       deux retours publiés en même temps sont tous deux gardés (écritures une à une).
//   Et aucun `(await lireDistVus()) ||` / `(await lireRetours()) ||` suivi d'une écriture ne reste dans le fichier.
// Tout est inventé (dépôt public). `--src` : la preuve sur le code d'avant (§6.1).
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const SRC = cheminSource();
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (m, fn) => { try { await fn(); } catch (e) { dit(false, m, e && e.stack); } };

// Une panne de lecture À LA DEMANDE : `panne(cle, n)` ⇒ la n-ième lecture de `cle` (et les suivantes) lève.
function monter(store) {
  const f = faireFond({ src: SRC, store });
  const get0 = f.ctx.chrome.storage.local.get;
  const lectures = {}; const pannes = {};
  f.ctx.chrome.storage.local.get = function (k, cb) {
    const cles = Array.isArray(k) ? k : (typeof k === 'string' ? [k] : Object.keys(k || {}));
    for (const c of cles) { lectures[c] = (lectures[c] || 0) + 1; if (pannes[c] && lectures[c] >= pannes[c]) return Promise.reject(new Error('storage en panne (banc)')); }
    return get0.call(this, k, cb);
  };
  return { f, panne: (c, n = 1) => { pannes[c] = (lectures[c] || 0) + n; } };
}
const RETOUR = (action) => ({ v: 1, issue: 'ok', action, etat: 'change', phrase: 'fait', geste: 'aucun', vars: {} });

(async () => {
  const MOI = '11111111-1111-4111-8111-111111111111';
  console.log('F2. Le registre des commandes prises à distance');
  await essaie('F2a', async () => {
    const t = Date.now();
    const m = monter({ vrmDistVus: { cmd_dist_dejaprise1: { at: t }, cmd_dist_aecrire01: { at: t, d: { etat: 'fait' }, cond: 'pris', ecrit: false } } });
    const avant = JSON.stringify(m.f.store.vrmDistVus);
    m.panne('vrmDistVus');
    await m.f.ctx.finirDist('cmd_dist_nouvelle1', MOI, { etat: 'pris', pour: MOI }, 'fait', { code: 'ok' }, 'pris');
    dit(JSON.stringify(m.f.store.vrmDistVus) === avant, 'finirDist : registre illisible ⇒ rien réécrit (les commandes déjà prises restent, jamais rejouées)', JSON.stringify(m.f.store.vrmDistVus));
  });
  await essaie('F2b', async () => {
    const t = Date.now();
    const m = monter({ vrmDistVus: { cmd_dist_dejaprise1: { at: t }, cmd_dist_aecrire01: { at: t, d: { etat: 'fait' }, cond: 'pris', ecrit: false } } });
    m.f.ctx.relaisEcrire = async () => true;   // l'issue part vers la ligne
    m.panne('vrmDistVus', 2);                   // la 1re lecture marche, la relecture après l'écriture lève
    await m.f.ctx.viderDistIssues(MOI);
    const v = m.f.store.vrmDistVus || {};
    dit(!!v.cmd_dist_dejaprise1 && !!v.cmd_dist_aecrire01, 'viderDistIssues : relecture ratée ⇒ rien réécrit (aucune entrée effacée)', JSON.stringify(v));
  });
  await essaie('F2c', async () => {
    const m = monter({ vrmDistVus: {} });
    const t0 = Date.now();
    await m.f.ctx.finirDist('cmd_dist_temoin001', MOI, { etat: 'pris', pour: MOI }, 'fait', { code: 'ok' }, 'pris');
    const v = m.f.store.vrmDistVus || {};
    dit(!!(v.cmd_dist_temoin001 && v.cmd_dist_temoin001.at >= t0), 'témoin : registre lisible ⇒ l’issue est notée', JSON.stringify(v));
  });

  console.log('\nF3. La liste des retours d’action');
  await essaie('F3a', async () => {
    const t = Date.now();
    const l = [1, 2, 3].map((i) => Object.assign(RETOUR('prix'), { id: 'r' + i, at: t - i * 1000, origine: 'clic', vu: false }));
    const m = monter({ vrmRetours: l });
    m.panne('vrmRetours');
    const r = await m.f.ctx.publierRetour(RETOUR('masquer'));
    dit(r === null && (m.f.store.vrmRetours || []).length === 3, 'publierRetour : lecture ratée ⇒ rien d’écrit (les 3 retours restent)', JSON.stringify((m.f.store.vrmRetours || []).map((x) => x.id)));
    const r2 = await m.f.ctx.retourVu('r1');
    dit(r2 && r2.ok === false && (m.f.store.vrmRetours || []).length === 3 && (m.f.store.vrmRetours || []).every((x) => x.vu === false), 'retourVu : lecture ratée ⇒ rien d’écrit', JSON.stringify(m.f.store.vrmRetours));
  });
  await essaie('F3b', async () => {
    const m = monter({ vrmRetours: [] });
    await Promise.all([m.f.ctx.publierRetour(RETOUR('prix')), m.f.ctx.publierRetour(RETOUR('masquer')), m.f.ctx.publierRetour(RETOUR('offre'))]);
    const a = (m.f.store.vrmRetours || []).map((x) => x.action).sort().join(',');
    dit(a === 'masquer,offre,prix', 'trois retours publiés EN MÊME TEMPS : les trois sont gardés (écritures une à une)', a);
  });

  console.log('\nLe motif');
  {
    const s = fs.readFileSync(SRC, 'utf8');
    const reste = (s.match(/\(await (?:lireDistVus|lireRetours)\(\)\) \|\| [{[]/g) || []).length;
    const lecteurSeul = (s.match(/const l = \(await lireRetours\(\)\) \|\| \[\];\n  const x = l\.find/g) || []).length;   // retourGeste : lecture seule (aucune écriture de la liste)
    dit(reste - lecteurSeul === 0, 'plus aucun « (await lireDistVus()) || {} » / « (await lireRetours()) || [] » suivi d’une écriture', `${reste - lecteurSeul} restant(s)`);
  }

  console.log(`\n${ko ? '❌' : '✅'} audit-extension-lecture-ratee : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
