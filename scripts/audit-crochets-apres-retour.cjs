#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// AUDIT · AUCUN CROCHET APRÈS UN RETOUR ANTICIPÉ (10 déc. 2026, après #1938)
// ════════════════════════════════════════════════════════════════════════════
// La panne : dans src/natif/ecrans/Annonces.jsx (#1918), `React.useEffect` de la sélection v4 était appelé APRÈS
// `if (ordinateur && travail && !enPrio) { return … }`. Un écran qui passait du téléphone au tableau de l'ordinateur
// rendait MOINS de crochets ⇒ React #300, « Cet écran a un souci » sur Annonces (corrigé par #1938, 6245a63f73).
// `npm run build` ne le voit pas, aucun banc n'avait changé de largeur pendant le rendu.
//
// Règle (celle de React) : dans un composant (nom en Majuscule) ou un crochet (`useX`) de src/natif/ecrans/, une fois
// qu'une instruction du corps peut RETOURNER (un `return` direct ou dans un `if`/bloc, hors fonction imbriquée), aucune
// instruction suivante du même corps n'appelle de crochet (`useX(…)`, `React.useX(…)`, `Natif.useX(…)`).
// Les appels dans une fonction imbriquée (rappel, effet) ne comptent pas : ils ne sont pas des appels de crochet du rendu.
//
// Usage : node scripts/audit-crochets-apres-retour.cjs           (tous les fichiers de src/natif/ecrans)
//         node scripts/audit-crochets-apres-retour.cjs --preuve  (le fichier d'AVANT #1938, lu dans git, doit être ROUGE,
//                                                                 et une mutation du fichier actuel aussi)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const parser = require('@babel/parser');

const RACINE = path.join(__dirname, '..');
const DOSSIER = path.join(RACINE, 'src', 'natif', 'ecrans');

const FONCTIONS = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression', 'ObjectMethod', 'ClassMethod']);
const estCrochet = (n) => /^use[A-Z0-9]/.test(n || '');

function nomAppel(c) {
  const f = c.callee;
  if (!f) return '';
  if (f.type === 'Identifier') return f.name;
  if (f.type === 'MemberExpression' && !f.computed && f.property && f.property.type === 'Identifier') return f.property.name;
  return '';
}

// Parcourt un nœud SANS entrer dans les fonctions imbriquées ; `voir(n)` pour chaque nœud.
function parcourir(n, voir) {
  if (!n || typeof n.type !== 'string') return;
  voir(n);
  for (const k of Object.keys(n)) {
    if (k === 'loc' || k === 'start' || k === 'end' || k === 'leadingComments' || k === 'trailingComments' || k === 'innerComments') continue;
    const v = n[k];
    if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string' && !FONCTIONS.has(x.type)) parcourir(x, voir); }
    else if (v && typeof v.type === 'string' && !FONCTIONS.has(v.type)) parcourir(v, voir);
  }
}
const contientRetour = (st) => { let oui = st.type === 'ReturnStatement'; parcourir(st, (x) => { if (x.type === 'ReturnStatement') oui = true; }); return oui; };
const crochetsDe = (st) => { const l = []; parcourir(st, (x) => { if (x.type === 'CallExpression' && estCrochet(nomAppel(x))) l.push({ nom: nomAppel(x), ligne: x.loc.start.line }); }); return l; };

function nomFonction(f, parent) {
  if (f.id && f.id.name) return f.id.name;
  if (parent && parent.type === 'VariableDeclarator' && parent.id.type === 'Identifier') return parent.id.name;
  return '';
}

function juger(source, fichier) {
  const ast = parser.parse(source, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
  const fautes = [];
  // Toutes les fonctions du fichier (à toute profondeur) : un composant peut être déclaré dans un autre.
  const pile = [[ast.program, null]];
  while (pile.length) {
    const [n, parent] = pile.pop();
    if (!n || typeof n.type !== 'string') continue;
    if (FONCTIONS.has(n.type) && n.body && n.body.type === 'BlockStatement') {
      const nom = nomFonction(n, parent);
      if (/^[A-Z]/.test(nom) || estCrochet(nom)) {
        let retour = null;
        for (const st of n.body.body) {
          if (retour) for (const c of crochetsDe(st)) fautes.push(`${fichier}:${c.ligne} · ${nom} appelle ${c.nom}() après le retour anticipé de la ligne ${retour}`);
          if (!retour && st.type !== 'FunctionDeclaration' && contientRetour(st)) retour = st.loc.start.line;
        }
      }
    }
    for (const k of Object.keys(n)) {
      if (k === 'loc') continue;
      const v = n[k];
      if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') pile.push([x, n]); }
      else if (v && typeof v.type === 'string') pile.push([v, n]);
    }
  }
  return fautes;
}

function tout() {
  const fautes = [];
  const fichiers = fs.readdirSync(DOSSIER).filter((f) => /\.jsx?$/.test(f)).sort();
  for (const f of fichiers) fautes.push(...juger(fs.readFileSync(path.join(DOSSIER, f), 'utf8'), 'src/natif/ecrans/' + f));
  return { fautes, n: fichiers.length };
}

let rouges = 0;
const dire = (ok, l) => { console.log(`${ok ? '✅' : '❌'} ${l}`); if (!ok) rouges++; };

const { fautes, n } = tout();
dire(n > 10, `${n} fichiers de src/natif/ecrans lus`);
dire(!fautes.length, `aucun crochet appelé après un retour anticipé${fautes.length ? ' — ' + fautes.slice(0, 6).join(' ; ') : ''}`);

if (process.argv.includes('--preuve')) {
  // 1. le fichier d'AVANT le correctif #1938 (6245a63f73^), lu dans git : doit être rouge
  let avant = '';
  try { avant = execFileSync('git', ['show', '6245a63f7391358745450b331e6f9c1b004e22c5^:src/natif/ecrans/Annonces.jsx'], { cwd: RACINE, encoding: 'utf8', maxBuffer: 64 << 20 }); } catch (_) { avant = ''; }
  if (!avant) dire(false, 'preuve : le fichier d’avant #1938 n’a pas pu être lu dans git (historique trop court ?)');
  else { const f = juger(avant, 'Annonces.jsx (avant #1938)'); dire(f.length > 0, `preuve : le fichier d’avant #1938 est ROUGE (${f[0] || 'aucune faute trouvée'})`); }
  // 2. mutation : un crochet ajouté après un retour anticipé d'un composant inventé ⇒ rouge ; dans un rappel ⇒ vert
  const mut = 'export default function Ecran({ ordi }) {\n  const [a] = React.useState(0);\n  if (ordi) { return null; }\n  React.useEffect(() => {}, []);\n  return a;\n}\n';
  dire(juger(mut, 'mutation').length === 1, 'mutation : useEffect après `if (ordi) return` ⇒ rouge');
  const sain = 'export default function Ecran({ ordi }) {\n  const [a] = React.useState(0);\n  const f = () => { if (ordi) return 1; return useTruc(); };\n  if (ordi) { return null; }\n  const g = () => React.useMemo(() => 1, []);\n  return a;\n}\n';
  dire(juger(sain, 'sain').length === 0, 'témoin : crochets et retours dans des fonctions imbriquées ⇒ vert');
}

console.log(`\n${rouges ? '❌' : '✅'} audit-crochets-apres-retour : ${rouges} rouge(s)`);
process.exit(rouges ? 1 : 0);
