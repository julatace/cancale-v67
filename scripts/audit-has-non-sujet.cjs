#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « PAS DE NOUVEAU :has() NON-SUJET » (29 nov., vitesse-3 — docs/passation/2026-11-29-vitesse-3.md).
//
//    node scripts/audit-has-non-sujet.cjs            la liste et le plafond
//    node scripts/audit-has-non-sujet.cjs <racine>   sur un autre arbre (preuve : l'arbre d'avant est ROUGE)
//
//  MESURÉ (banc iphone-rapide, `XP_HAS=1`, 1512 ×4) : une règle où quelque chose SUIT le `:has(…)` (« .a:has(.b) > * »,
//  un `:has()` NON-SUJET) suffit, à elle seule et même quand son ancre n'est pas dans la page, à faire restyler tout
//  l'écran à chaque insertion : 650 à 1 400 ms pour un <div> ajouté au cœur d'Achats (cocher une case, taper une lettre),
//  5 à 80 ms sans elles. Elles ont été réécrites (drapeaux `data-vrm-*` de src/drapeauxRacine.js par
//  `node scripts/alleger-has.cjs --non-sujet --tout --ecrire`, ou à la main en `:has()` sujet, même spécificité).
//  Celles qui RESTENT ont été mesurées sans effet sur Aujourd'hui, Annonces, Ventes et Achats (bissection `XP_HAS`).
//  Cet audit garde la porte : le nombre de non-sujets dans src/**/*.css ne monte plus (PLAFOND). Une nouvelle règle de
//  ce genre ⇒ ROUGE, avec son sélecteur : l'écrire avec un drapeau (le script) ou en `:has()` sujet.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const RACINE = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const PLAFOND = 18;   // les non-sujets restants le 29 nov. (mesurés sans effet ; l’arbre d’avant en porte 140) — ne pas monter

function feuilles(d, l = []) { for (const n of fs.readdirSync(d)) { const p = path.join(d, n); const s = fs.statSync(p); if (s.isDirectory()) feuilles(p, l); else if (/\.css$/.test(n)) l.push(p); } return l; }
// Les préludes de règles (le texte avant chaque « { » qui n'est pas une at-règle), commentaires retirés.
function preludes(css) {
  const out = []; let debut = 0; const s = css.replace(/\/\*[\s\S]*?\*\//g, (m) => ' '.repeat(m.length));
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'") { const q = c; i++; while (i < s.length && s[i] !== q) { if (s[i] === '\\') i++; i++; } continue; }
    if (c === ';' || c === '}') { debut = i + 1; continue; }
    if (c === '{') { const pre = s.slice(debut, i).trim(); if (pre && pre[0] !== '@') out.push(pre); debut = i + 1; }
  }
  return out;
}
const parties = (sel) => { const out = []; let d = 0, cur = ''; for (const ch of sel) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && d === 0) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map((x) => x.trim()).filter(Boolean); };
// Un `:has(` au niveau 0 du sélecteur (pas dans :is/:not/:where) suivi d'un combinateur puis d'un composé.
function nonSujet(p) {
  let d = 0;
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (c === '[') { const f = p.indexOf(']', i); i = f < 0 ? p.length : f; continue; }
    if (c === '(') { d++; continue; } if (c === ')') { d--; continue; }
    if (d === 0 && p.startsWith(':has(', i)) {
      let k = i + 4, q = 0; for (; k < p.length; k++) { if (p[k] === '(') q++; if (p[k] === ')') { q--; if (q === 0) break; } }
      // la fin du composé, puis : reste-t-il un composé ?
      let e = k + 1, r = 0; for (; e < p.length; e++) { const x = p[e]; if (x === '[') { const f = p.indexOf(']', e); e = f < 0 ? p.length : f; continue; } if (x === '(') r++; else if (x === ')') { if (r === 0) break; r--; } else if (r === 0 && /[\s>+~]/.test(x)) break; }
      if (/\S/.test(p.slice(e))) return true;
      i = k;
    }
  }
  return false;
}
const trouves = [];
for (const f of feuilles(path.join(RACINE, 'src'))) {
  const css = fs.readFileSync(f, 'utf8'); if (!css.includes(':has(')) continue;
  for (const pre of preludes(css)) for (const p of parties(pre)) if (nonSujet(p)) trouves.push({ f: path.relative(RACINE, f), p: p.replace(/\s+/g, ' ') });
}
for (const t of trouves) console.log(`  ${t.f} : ${t.p.slice(0, 200)}`);
if (trouves.length > PLAFOND) {
  console.log(`\n❌ audit-has-non-sujet : ${trouves.length} sélecteurs à \`:has()\` NON-SUJET (plafond ${PLAFOND}). Une seule de ces règles fait restyler tout l'écran à chaque insertion : réécris-la avec un drapeau (node scripts/alleger-has.cjs --non-sujet --tout --ecrire) ou en \`:has()\` sujet, même spécificité.`);
  process.exit(1);
}
console.log(`\n✅ audit-has-non-sujet : ${trouves.length} sélecteurs à \`:has()\` non-sujet (plafond ${PLAFOND}), tous mesurés sans effet.`);
