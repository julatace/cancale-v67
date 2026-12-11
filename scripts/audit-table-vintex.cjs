#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LA TABLE « Vintex → VRM » (8 déc. 2026, ext. 5.583.0) CONTRE background.js
//
//  Julien, 8 déc. : « Vintex le fait, je t'ai envoyé tout le rapport, copie ». La table de
//  docs/passation/2026-12-08-requetes-vintex.md dit, appel par appel, ce que fait VRM et si c'est identique.
//   T1 chaque ligne porte, dans la colonne VRM, un extrait entre accents graves présent dans background.js
//      (sinon la table ment : l'appel a changé ou n'existe pas)
//   T2 chaque « non » donne une raison (colonne 4 non vide)
//   T3 les trois écritures des favoris sont « oui » (hôte, chemin, corps, transport de Vintex)
//   T4 la liste de « Mes commandes » est « oui » et background.js l'envoie à l'hôte de l'API (`hoteApiCommandes`)
//  `--src <background.js>` juge un autre fichier.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const i = process.argv.indexOf('--src');
const BG = fs.readFileSync(i > 0 ? path.resolve(process.argv[i + 1]) : path.join(R, 'vinted-sync-extension', 'background.js'), 'utf8');
const DOC = fs.readFileSync(path.join(R, 'docs', 'passation', '2026-12-08-requetes-vintex.md'), 'utf8');
let ok = 0, ko = 0;
const dit = (c, t, d) => { if (c) { ok++; console.log('  ✅ ' + t); } else { ko++; console.log('  ❌ ' + t + (d ? '  → ' + d : '')); } };
const debut = DOC.indexOf('| Vintex (observateur du 8 déc.) |');
const lignes = debut < 0 ? [] : DOC.slice(debut).split('\n').slice(2).filter((l) => /^\|/.test(l)).map((l) => l.split('|').slice(1, -1).map((x) => x.trim()));
dit(lignes.length >= 12, `T0 la table est lue (${lignes.length} lignes)`);
const absents = [], sansRaison = [];
for (const [vx, vrm, id, raison] of lignes) {
  const m = /`([^`]+)`/.exec(vrm || '');
  if (!m || !BG.includes(m[1])) absents.push(vx.slice(0, 60));
  if (id === 'non' && !(raison || '').trim()) sansRaison.push(vx.slice(0, 60));
}
dit(!absents.length, 'T1 chaque appel VRM de la table existe dans background.js', JSON.stringify(absents));
dit(!sansRaison.length, 'T2 chaque « non » a sa raison', JSON.stringify(sansRaison));
const ligne = (re) => lignes.find((l) => re.test(l[0]));
const ecr = [/^POST api\.vinted\.fr\/messaging\/main\/inquiries/, /^POST www\.vinted\.fr\/api\/v2\/transactions\/\{id\}\/offers/, /^POST api\.vinted\.fr\/messaging\/main\/conversations\/\{uuid\}\/replies/].map(ligne);
dit(ecr.every((l) => l && l[2] === 'oui'), 'T3 les trois écritures des favoris sont identiques à Vintex', JSON.stringify(ecr.map((l) => l && l[2])));
const cmd = ligne(/escrow-orders\/api\/v2\/current-user\/escrow-orders/);
dit(cmd && cmd[2] === 'oui' && /hoteApi: hoteApiCommandes\(domain\)/.test(BG) && /function hoteApiCommandes\(domain\)/.test(BG), 'T4 « Mes commandes » sur l’hôte de l’API, comme la page de Vinted');
console.log(ko ? `❌ table Vintex → VRM : ${ko} rouge(s), ${ok} vert(s)` : `✅ table Vintex → VRM : ${ok} vert(s)`);
process.exit(ko ? 1 : 0);
