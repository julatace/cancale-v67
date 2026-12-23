#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// audit-ia-invisible (22 déc. 2026 soir) — Julien (relayé) : voir quelle IA a travaillé « ça fait pas très vendeur ». Le
// choix du moteur (IA de Chrome, IA en ligne, règles) reste automatique et INVISIBLE : aucun texte VISIBLE des résultats
// produits par l'IA (réponses aux acheteurs, annonce, robot, panneau de l'extension) ne nomme le moteur. Seuls « proposé » /
// « à vérifier » marquent ce que VRM a rempli. La source reste comptée côté serveur (IA en ligne : crédits, coût, page du
// propriétaire) — hors de cet audit.
// Lit les VALEURS des clés (5 langues), jamais les commentaires. Hors périmètre, assumé : la vitrine des offres (« IA en
// ligne : 25 annonces par mois » décrit ce qui est vendu, pas qui a écrit un résultat) et la page du propriétaire.
// `--racine <dir>` : un autre arbre (preuve sur origin/main) ; `--prouve` : une mutation par fichier ⇒ rouge.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const iR = process.argv.indexOf('--racine');
const R = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.resolve(__dirname, '..');
const MOTEUR = /IA de Chrome|IA en ligne|Chrome[’']s AI|Chrome AI|online AI|Chromes KI|Chrome-KI|KI von Chrome|Online-KI|IA di Chrome|IA online|IA en línea/i;
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
// Les fichiers de textes des résultats IA ; `cles` : un filtre sur la clé (sinon toutes).
const TEXTES = [
  // (23 déc., ia-verif) `iaEnLigne.*` (compteur de l'abonnement, page du propriétaire : Paramètres → Abonnement,
  // IaEnLigneCompteur) vit dans reponsesIA.js depuis le train ext 14 : c'est la vitrine de ce qui est vendu, hors périmètre
  // (en-tête) — toutes les autres clés de ce fichier restent jugées (mutation rac.src.ia).
  { f: 'reponsesIA.js', cles: /^(?!iaEnLigne\.)/ }, { f: 'enAttente.js' }, { f: 'annonceVinted.js' }, { f: 'robotIA.js' },
  { f: 'atelierVente.js', cles: /^fs\.propose\./ }, { f: 'automatismesClairs.js', cles: /^ac\.a\.repondreAcheteurs/ },
];
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };

const fautes = [];
let lus = 0;
for (const lg of LANGUES) for (const t of TEXTES) {
  const p = path.join(R, 'src/i18n/langues', lg, t.f);
  if (!fs.existsSync(p)) continue;
  lus++;
  for (const l of fs.readFileSync(p, 'utf8').split('\n')) {
    const m = l.match(/^\s*"([^"]+)":\s*(.*)$/); if (!m) continue;
    if (t.cles && !t.cles.test(m[1])) continue;
    if (MOTEUR.test(m[2])) fautes.push(`${lg}/${t.f} ${m[1]}`);
  }
}
dit(lus >= 10, `les textes des résultats IA sont lus (${lus} fichiers)`);
dit(!fautes.length, 'aucun texte visible d’un résultat IA ne nomme le moteur (5 langues)', fautes.slice(0, 8).join(' | '));
// Le panneau de l'extension : les libellés `rac_*` (Répondre aux acheteurs) de vrm-ui.js.
const ui = path.join(R, 'vinted-sync-extension/vrm-ui.js');
const fautesUi = fs.existsSync(ui) ? fs.readFileSync(ui, 'utf8').split('\n').filter((l) => /^\s*rac_\w+:\s*\{/.test(l) && MOTEUR.test(l)).map((l) => l.trim().slice(0, 40)) : [];
dit(!fautesUi.length, 'le panneau de l’extension (Répondre aux acheteurs) ne nomme pas le moteur', fautesUi.join(' | '));
// Le code des écrans : aucune clé `rbia.moteur.*` affichée (le moteur du robot n'est jamais écrit).
const dr = path.join(R, 'src/robot/assistant/DemanderRobot.jsx');
if (fs.existsSync(dr)) dit(!/tr\(\s*'rbia\.moteur\./.test(fs.readFileSync(dr, 'utf8')), 'la feuille du robot n’affiche pas le moteur');

console.log(`\n${ko ? '❌' : '✅'} audit-ia-invisible : ${ok} verts, ${ko} rouge(s)`);
process.exitCode = ko ? 1 : 0;

if (process.argv.includes('--prouve')) {
  const M = [
    ['src/i18n/langues/fr/reponsesIA.js', '"rac.src.ia": "', '"rac.src.ia": "IA de Chrome · '],
    ['src/i18n/langues/fr/reponsesIA.js', '"rac.ia.ok": "', '"rac.ia.ok": "IA en ligne · '],
    ['src/i18n/langues/de/reponsesIA.js', '"rac.ia.ok": "', '"rac.ia.ok": "Chrome-KI: '],
    ['src/i18n/langues/en/automatismesClairs.js', '"ac.a.repondreAcheteurs.pq": "', '"ac.a.repondreAcheteurs.pq": "Chrome’s AI: '],
    ['vinted-sync-extension/vrm-ui.js', 'rac_ia_ok: { fr: "', 'rac_ia_ok: { fr: "IA en ligne : '],
  ];
  let rouges = 0;
  for (const [f, a, b] of M) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ia-inv-'));
    try {
      for (const lg of LANGUES) for (const t of TEXTES) { const s = path.join(R, 'src/i18n/langues', lg, t.f); if (fs.existsSync(s)) { fs.mkdirSync(path.join(dir, 'src/i18n/langues', lg), { recursive: true }); fs.copyFileSync(s, path.join(dir, 'src/i18n/langues', lg, t.f)); } }
      fs.mkdirSync(path.join(dir, 'vinted-sync-extension'), { recursive: true }); fs.copyFileSync(ui, path.join(dir, 'vinted-sync-extension/vrm-ui.js'));
      const cible = path.join(dir, f); const s = fs.readFileSync(cible, 'utf8');
      if (!s.includes(a)) { console.log(`❌ mutation ${f} : motif introuvable`); continue; }
      fs.writeFileSync(cible, s.replace(a, b));
      let code = 0; try { cp.execFileSync(process.execPath, [__filename, '--racine', dir], { stdio: 'pipe' }); } catch (e) { code = e.status || 1; }
      console.log((code ? '✅' : '❌') + ` mutation ${f} ⇒ ${code ? 'rouge' : 'reste vert'}`); if (code) rouges++;
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }
  console.log(`--prouve : ${rouges}/${M.length} mutations rouges`);
  if (rouges !== M.length) process.exitCode = 1;
}
