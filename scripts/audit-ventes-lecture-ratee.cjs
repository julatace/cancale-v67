#!/usr/bin/env node
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  UNE RELECTURE RATÉE N'EFFACE PAS LES VENTES D'UN COMPTE (29 déc., capture de Julien : « Dernières ventes » montrait des ventes d'il y a
//  trois semaines — « je veux les vraies dernières ventes »). CLAUDE.md §5 : une lecture ratée n'écrit RIEN.
//    1. src/ventesDesComptes.js : compte A lu (vente du jour), puis sa relecture échoue ⇒ sa vente du jour reste, A est nommé dans `ko` ;
//       la vente la plus récente de la liste reste celle de A (jamais celles, plus vieilles, du compte B) ;
//    2. jamais une vente inventée : un compte qui n'a JAMAIS été lu n'apporte rien (`lues` faux s'il est seul) ;
//    3. src/App.jsx passe par ce module AVEC sa mémoire (`ventesOkParCompte`) et la relecture d'un compte (`relireVentesCompte`) la tient.
//  `--mutation` : la mémoire retirée du module ⇒ le contrôle 1 doit devenir rouge.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const os = require('os');
const RACINE = path.join(__dirname, '..');
let ko = 0;
const dire = (ok, l) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}`); };

(async () => {
  let src = fs.readFileSync(path.join(RACINE, 'src', 'ventesDesComptes.js'), 'utf8');
  if (process.argv.includes('--mutation')) {
    const m = src.replace(/else if \(memoire && uid && Array\.isArray\(memoire\[uid\]\)\) items = memoire\[uid\];/, '');
    if (m === src) { console.log('❌ mutation : motif introuvable'); process.exit(1); }
    src = m; console.log('ℹ️  mutation : la mémoire de la dernière lecture réussie est retirée');
  }
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vdc-')), 'm.mjs');
  fs.writeFileSync(f, src);
  const { ventesDesComptes } = await import('file://' + f);
  const A = { vinted_user_id: 111, login: 'grand' }, Bc = { vinted_user_id: 222, login: 'petit' };
  const jour = '2026-12-28T18:54:33Z', vieux = '2026-12-08T10:00:00Z';
  const memoire = {};
  const lu1 = ventesDesComptes([{ a: A, sold: { ok: true, items: [{ transaction_id: 1, date: jour }] } }, { a: Bc, sold: { ok: true, items: [{ transaction_id: 2, date: vieux }] } }], memoire);
  dire(lu1.lues && lu1.toutes.length === 2 && lu1.ko.length === 0, `première lecture : 2 ventes, aucun compte en échec (${lu1.toutes.length}, ko ${lu1.ko.join(',')})`);
  const lu2 = ventesDesComptes([{ a: A, sold: { ok: false, items: [] } }, { a: Bc, sold: { ok: true, items: [{ transaction_id: 2, date: vieux }] } }], memoire);
  const plusRecente = [...lu2.toutes].sort((x, y) => Date.parse(y.date) - Date.parse(x.date))[0];
  dire(lu2.toutes.some((o) => o.transaction_id === 1) && plusRecente && plusRecente.transaction_id === 1 && lu2.ko.join(',') === '111',
    `relecture de « grand » ratée : sa vente du jour reste la plus récente (${plusRecente ? plusRecente.date : '—'}), « grand » nommé en échec (ko ${lu2.ko.join(',')})`);
  const lu3 = ventesDesComptes([{ a: { vinted_user_id: 333 }, sold: { ok: false, items: [] } }], {});
  dire(!lu3.lues && lu3.toutes.length === 0 && lu3.ko.join(',') === '333', `un compte jamais lu n'apporte rien (lues ${lu3.lues}, ${lu3.toutes.length} vente)`);
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8').replace(/\/\/[^\n]*/g, '');
  dire(/ventesDesComptesLues\(liste,\s*ventesOkParCompte\.current\)/.test(app) && /ventesOkParCompte\.current\[uid\]\s*=\s*sold\.items/.test(app) && !/if\(!sold\.ok\) continue; lues=true;/.test(app),
    'App.jsx : la construction des ventes passe par le module avec sa mémoire, la relecture d’un compte la tient');
  console.log(ko ? `\n${ko} contrôle(s) rouge(s)` : '\nTout est vert');
  process.exit(ko ? 1 : 0);
})();
