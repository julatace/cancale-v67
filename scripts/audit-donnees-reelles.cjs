#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  GARDIEN — AUCUNE ADRESSE RÉELLE DANS LE DÉPÔT (2 déc., lot retrait-adresse-reelle)
//  Le dépôt est PUBLIC. Une adresse de relais iCloud de Vinted (sans doute réelle), ses
//  boîtes de réception, son adresse postale et son SIRET y étaient écrits (commentaires,
//  tests, journal). Remplacés par des valeurs fictives (exemple.test, jetons inventés) ;
//  la règle qui reconnaît un relais (`demasquerRelais`, api/_lib/lire-email.js) lit un
//  MOTIF (« …_at_…@icloud.com »), jamais une adresse précise.
//  Ce gardien les empêche de revenir SANS les écrire : il ne garde que leur empreinte
//  (sha-256 tronquée) et compare celle de chaque morceau de mot du dépôt.
//  ⚠️ Elles restent dans l'HISTORIQUE git (réécrire l'historique serait destructeur).
//    node scripts/audit-donnees-reelles.cjs
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const R = process.env.VRM_RACINE || path.join(__dirname, '..');
// Empreintes (sha-256 du texte en minuscules, 24 premiers caractères) — jamais le texte.
const INTERDITS = new Set([
  'd1328e2bb8ad79a23133bfb6', 'c393f673d902bb877d1ee053', 'bd93757ae528f317d2370a09', '5d6a68da191944bc4d53efd2',
  '08c56a9cc2c269310fcb58b5', '31d93ed6b51858fc0fe238a3', 'ce5af10b2a3898baef94d017', '3ca74bdcbe8b9468bef468b0',
  '3e27924c4ea2ab2d9583881d', 'cc973cd47c75c09c99d40b50', '3fc5c935d23bf80d944f41a4', 'fa0279233097ebca57a97355',
  '8a4eb9b8c3f88d4ff61649ff',
]);
const empreinte = (s) => crypto.createHash('sha256').update(s.toLowerCase()).digest('hex').slice(0, 24);

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d ? ' — ' + d : ''}`); };

// Les fichiers suivis par git (sinon tout le dossier, hors node_modules et dépendances).
function liste() {
  const g = spawnSync('git', ['ls-files'], { cwd: R, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (g.status === 0 && g.stdout.trim()) return g.stdout.split('\n').filter(Boolean);
  const out = [], pile = [''];
  while (pile.length) {
    const d = pile.pop();
    for (const e of fs.readdirSync(path.join(R, d), { withFileTypes: true })) {
      if (/^(node_modules|\.git|dist)$/.test(e.name)) continue;
      const rel = path.join(d, e.name);
      if (e.isDirectory()) pile.push(rel); else out.push(rel);
    }
  }
  return out;
}
const BINAIRE = /\.(zip|xpi|png|jpe?g|gif|pdf|webp|ico|woff2?|ttf|otf|mp4|webm|onnx|bin|wasm|gz)$/i;

const trouves = [];
let lus = 0;
for (const f of liste()) {
  if (BINAIRE.test(f)) continue;
  let t;
  try { t = fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { continue; }
  lus++;
  const vus = new Set();
  const re = /[A-Za-z0-9_.+@-]{6,120}/g; let m;
  while ((m = re.exec(t))) {
    const mot = m[0];
    if (!/\d/.test(mot) && !mot.includes('@')) continue;   // une adresse, un jeton, un SIRET portent un chiffre ou un @
    const morceaux = new Set([mot, ...mot.split(/[@.+-]/), ...mot.split(/[@._+-]/)]);
    for (const p of morceaux) {
      if (p.length < 6 || vus.has(p)) continue;
      vus.add(p);
      if (INTERDITS.has(empreinte(p))) trouves.push(`${f}:${t.slice(0, m.index).split('\n').length}`);
    }
  }
}
dit(lus > 500, `les fichiers du dépôt sont lus (${lus})`, String(lus));
dit(!trouves.length, 'aucune adresse réelle connue (relais iCloud, boîtes de réception, adresse postale, SIRET) dans le dépôt', [...new Set(trouves)].slice(0, 10).join(' · '));
// La règle qui reconnaît un relais lit un MOTIF : elle démasque une adresse fictive de la même forme.
(async () => {
  try {
    const { demasquerRelais } = await import('file://' + path.join(R, 'api', '_lib', 'lire-email.js'));
    const r = demasquerRelais('SEUR via Vinted <shipping_at_relay_vinted_com_h8i9j0k1l2m3n4_exem0002@icloud.com>');
    dit(/relay\.vinted/i.test(r), 'un relais iCloud FICTIF de la même forme est reconnu (motif, pas adresse)', JSON.stringify(r));
  } catch (e) { dit(false, 'api/_lib/lire-email.js se charge', e.message); }
  console.log(`\n${ko ? '❌' : '✅'} Données réelles : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
