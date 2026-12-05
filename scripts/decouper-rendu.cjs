// ════════════════════════════════════════════════════════════════════════════
//  DÉCOUPER LE RENDU D'UN RÔLE D'UN COMPOSANT — lot C0 (5 déc.)
//  docs/passation/2026-12-05-decoupe-comptabilite.md
//
//    node scripts/decouper-rendu.cjs <fichier> <Composant> <rôle> <ligne> <module>
//        → dit ce qui partirait (rien n'est écrit)
//    … --appliquer   écrit le module et retouche le fichier
//
//    ex. node scripts/decouper-rendu.cjs src/ecrans/Comptabilite.jsx Comptabilite bordereaux 30148 compta/RenduBordereaux.jsx
//
//  Ce qui part : UN enfant JSX `{curSub==='rôle' && …}` du rendu de <Composant>, commençant à <ligne>. Il devient
//  `RenduX` (fichier <module>, relatif au dossier du fichier), chargé à la demande (`aLaDemande`). Le composant garde
//  TOUS ses hooks, dans le même ordre ; il passe à RenduX un objet `c` qui porte exactement les liaisons du composant
//  que l'enfant lisait (variables libres, Babel), et RenduX les relit par déstructuration. Le texte de l'enfant ne
//  change pas d'un caractère : il est copié tel quel dans RenduX.
//  Ce qui vient du MODULE (imports, déclarations de tête) est réimporté par RenduX (une déclaration de tête est
//  exportée par le fichier si elle ne l'était pas).
//
//  Refus (rien n'est écrit) :
//   · l'enfant n'est pas `{curSub === 'rôle' && …}` (le rôle doit être la PREMIÈRE condition de la chaîne `&&`) ;
//   · il appelle un hook (`useXxx(`) — même dans une fonction interne : l'ordre des hooks ne doit jamais bouger ;
//   · il réaffecte une liaison du composant (`x = …`, `x++`) ;
//   · une liaison qu'il lit est réaffectée par le composant HORS du rendu (dans un geste, un effet) : la copie
//     passée par `c` ne verrait pas la nouvelle valeur ;
//   · il lit `this` ou `arguments`.
//
//  Recollage pour les audits (scripts/_source-app.cjs) : le fichier garde
//    `{/* ⟦→ rendu #ID⟧ */curSub==='rôle' && <RenduX c={{ … }}/>}`
//  et le module porte l'enfant d'origine entre `{/* ⟦← rendu #ID début⟧ */}` et `{/* ⟦← rendu #ID fin⟧ */}` :
//  `sourceAppCode` remet l'enfant à sa place, octet pour octet (scripts/audit-decouper-rendu.cjs le prouve).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const NM = path.join(__dirname, '..', 'node_modules', '@babel') + '/';
const parser = require(NM + 'parser');
const traverse = require(NM + 'traverse').default;

function analyser(src, { composant, role, ligne }) {
  const ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx'], ranges: true });
  let comp = null;
  traverse(ast, { FunctionDeclaration(p) { if (p.node.id && p.node.id.name === composant && p.parentPath.isProgram()) { comp = p; p.stop(); } } });
  if (!comp) return { refus: [`composant ${composant} introuvable au niveau du module`] };
  let cont = null;
  comp.traverse({ JSXExpressionContainer(p) { if (!cont && p.node.loc.start.line === ligne && (p.parentPath.isJSXFragment() || p.parentPath.isJSXElement())) cont = p; } });
  if (!cont) return { refus: [`aucun enfant JSX {…} ne commence ligne ${ligne} dans ${composant}`] };
  const refus = [];
  // La condition : `curSub === 'rôle' && …`, le rôle en PREMIER.
  let e = cont.node.expression;
  while (e && e.type === 'LogicalExpression' && e.operator === '&&') e = e.left;
  const roleOk = e && e.type === 'BinaryExpression' && (e.operator === '===' || e.operator === '==') && e.left.type === 'Identifier' && e.left.name === 'curSub' && e.right.type === 'StringLiteral' && e.right.value === role;
  if (!roleOk || cont.node.expression.type !== 'LogicalExpression') refus.push(`l'enfant n'est pas {curSub==='${role}' && …}`);
  const compScope = comp.scope;
  const dansComp = (scope) => { for (let s = scope; s; s = s.parent) if (s === compScope) return true; return false; };
  const dansCont = (n) => n.start >= cont.node.start && n.end <= cont.node.end;
  const libres = new Map();   // nom -> binding (liaisons du composant)
  const module_ = new Map();  // nom -> binding (liaisons du module)
  const noter = (p, nom) => {
    const b = p.scope.getBinding(nom);
    if (!b) return;                                       // global (window, document…)
    if (dansCont(b.identifier)) return;                   // déclaré DANS l'enfant
    if (b.scope === p.scope.getProgramParent()) { module_.set(nom, b); return; }
    if (dansComp(b.scope)) libres.set(nom, b);
  };
  cont.traverse({
    Identifier(p) { if (p.isReferencedIdentifier()) noter(p, p.node.name); },
    JSXIdentifier(p) {
      const par = p.parentPath;
      const estNom = (par.isJSXOpeningElement() || par.isJSXClosingElement()) && par.node.name === p.node;
      const estObjet = par.isJSXMemberExpression() && par.node.object === p.node;
      if ((estNom && /^[A-Z_$]/.test(p.node.name)) || estObjet) noter(p, p.node.name);
    },
    CallExpression(p) { const c = p.node.callee; if (c.type === 'Identifier' && /^use[A-Z]/.test(c.name)) refus.push(`appel de hook ${c.name}( ligne ${p.node.loc.start.line}`); },
    ThisExpression(p) { if (!p.getFunctionParent() || p.getFunctionParent() === comp) refus.push(`this ligne ${p.node.loc.start.line}`); },
    'AssignmentExpression|UpdateExpression'(p) {
      const cible = p.node.type === 'AssignmentExpression' ? p.node.left : p.node.argument;
      if (cible.type === 'Identifier') { const b = p.scope.getBinding(cible.name); if (b && !dansCont(b.identifier) && dansComp(b.scope)) refus.push(`réaffecte ${cible.name} (liaison du composant) ligne ${p.node.loc.start.line}`); }
    },
  });
  cont.traverse({ Identifier(p) { if (p.node.name === 'arguments' && p.isReferencedIdentifier() && !p.scope.getBinding('arguments')) { const f = p.getFunctionParent(); if (!f || f === comp) refus.push(`arguments ligne ${p.node.loc.start.line}`); } } });
  for (const [nom, b] of libres) for (const cv of b.constantViolations) {
    if (dansCont(cv.node)) continue;
    if (cv.getFunctionParent() !== comp) refus.push(`${nom} est réaffectée hors du rendu (ligne ${cv.node.loc.start.line}) : la copie passée par c serait périmée`);
  }
  // Ce que le module doit importer.
  const imports = new Map();   // source -> [{ type, imported, local }]
  const deTete = [];
  for (const [nom, b] of module_) {
    if (b.kind === 'module') {
      const decl = b.path.parentPath.node; const sp = b.path.node;
      const l = imports.get(decl.source.value) || []; imports.set(decl.source.value, l);
      l.push(sp.type === 'ImportDefaultSpecifier' ? { type: 'defaut', local: nom } : sp.type === 'ImportNamespaceSpecifier' ? { type: 'ns', local: nom } : { type: 'nomme', imported: sp.imported.type === 'StringLiteral' ? JSON.stringify(sp.imported.value) : sp.imported.name, local: nom });
    } else deTete.push(nom);
  }
  return { ast, comp, cont, refus: [...new Set(refus)], libres: [...libres.keys()].sort(), imports, deTete: deTete.sort() };
}

function appliquer(fichier, { composant, role, ligne, module: modRel }) {
  const src = fs.readFileSync(fichier, 'utf8');
  const a = analyser(src, { composant, role, ligne });
  if (a.refus.length) return a;
  const nomRendu = path.basename(modRel).replace(/\.jsx?$/, '');
  if (!/^Rendu[A-Z]\w*$/.test(nomRendu)) return { ...a, refus: [`le module doit s'appeler RenduXxx.jsx (${nomRendu})`] };
  if (new RegExp('\\b' + nomRendu + '\\b').test(src)) return { ...a, refus: [`${nomRendu} existe déjà dans ${fichier}`] };
  const ID = nomRendu.replace(/^Rendu/, '').toLowerCase() + '-' + role;
  const modAbs = path.join(path.dirname(fichier), modRel);
  const relDe = (spec) => { if (!spec.startsWith('.')) return spec; let r = path.relative(path.dirname(modAbs), path.resolve(path.dirname(fichier), spec)).split(path.sep).join('/'); return r.startsWith('.') ? r : './' + r; };
  const versFichier = (() => { let r = path.relative(path.dirname(modAbs), fichier).split(path.sep).join('/'); return r.startsWith('.') ? r : './' + r; })();
  const texteEnfant = src.slice(a.cont.node.start, a.cont.node.end);
  // Le module.
  let tete = `// Découpé de ${path.basename(fichier)} (lot C0/C1…, 5 déc.) : le rendu du rôle « ${role} », chargé à la demande.\n`
    + `// Déplacement MÉCANIQUE (scripts/decouper-rendu.cjs) : le texte de l'enfant est celui de ${path.basename(fichier)}, inchangé ;\n`
    + `// ce qu'il lit du composant arrive par \`c\`. Voir docs/passation/2026-12-05-decoupe-comptabilite.md.\n`;
  for (const [srcImp, l] of [...a.imports.entries()].sort((x, y) => x[0].localeCompare(y[0]))) {
    const def = l.find((x) => x.type === 'defaut'), ns = l.find((x) => x.type === 'ns'), nommes = l.filter((x) => x.type === 'nomme');
    const parts = [];
    if (def) parts.push(def.local);
    if (ns) parts.push('* as ' + ns.local);
    if (nommes.length) parts.push('{ ' + nommes.map((x) => (x.imported === x.local ? x.local : `${x.imported} as ${x.local}`)).sort().join(', ') + ' }');
    tete += `import ${parts.join(', ')} from '${relDe(srcImp)}';\n`;
  }
  if (a.deTete.length) tete += `import { ${a.deTete.join(', ')} } from '${versFichier}';\n`;
  const corps = `\nexport function ${nomRendu}({ c }) {\n  const { ${a.libres.join(', ')} } = c;\n  return (<>{/* ⟦← rendu #${ID} début⟧ */}\n${texteEnfant}\n{/* ⟦← rendu #${ID} fin⟧ */}</>);\n}\n`;
  // Le fichier : l'enfant remplacé, la racine paresseuse posée, les déclarations de tête exportées.
  const appel = `{/* ⟦→ rendu #${ID}⟧ */curSub==='${role}' && <${nomRendu} c={{ ${a.libres.join(', ')} }}/>}`;
  let out = src.slice(0, a.cont.node.start) + appel + src.slice(a.cont.node.end);
  const lazy = `const ${nomRendu} = aLaDemande(() => import('./${modRel}').then((m) => ({ default: m.${nomRendu} })));   // (lot C, 5 déc.) le rendu « ${role} » de ${composant}\n`;
  const iComp = out.indexOf(`\nfunction ${composant}(`);
  out = out.slice(0, iComp + 1) + lazy + out.slice(iComp + 1);
  if (a.deTete.length) {
    const deja = new Set(); for (const m of out.matchAll(/^export \{([^}]*)\};?\s*$/gm)) for (const n of m[1].split(',')) deja.add(n.trim().split(/\s+as\s+/).pop());
    for (const n of a.ast.program.body) if (n.type === 'ExportNamedDeclaration' && n.declaration) { const d = n.declaration; if (d.id) deja.add(d.id.name); else if (d.declarations) for (const x of d.declarations) deja.add(x.id.name); }
    const manque = a.deTete.filter((n) => !deja.has(n));
    // Les noms rejoignent la DERNIÈRE liste `export { … };` du fichier (scripts/_source-app.cjs la retire au recollage) ;
    // sans liste finale, une nouvelle est posée.
    if (manque.length) {
      const m = /\nexport \{([^}]*)\};\s*$/.exec(out);
      if (m) out = out.slice(0, m.index) + `\nexport { ${m[1].trim()}, ${manque.join(', ')} };\n`;
      else out = out.replace(/\n*$/, '\n') + `export { ${manque.join(', ')} };\n`;
    }
  }
  fs.mkdirSync(path.dirname(modAbs), { recursive: true });
  fs.writeFileSync(modAbs, tete + corps);
  fs.writeFileSync(fichier, out);
  return { ...a, ecrit: [modAbs, fichier], ID, nomRendu };
}

module.exports = { analyser, appliquer };

if (require.main === module) {
  const [fichier, composant, role, ligneS, modRel] = process.argv.slice(2);
  if (!fichier || !composant || !role || !ligneS || !modRel) { console.error('usage : node scripts/decouper-rendu.cjs <fichier> <Composant> <rôle> <ligne> <module> [--appliquer]'); process.exit(2); }
  const opts = { composant, role, ligne: Number(ligneS), module: modRel };
  const r = process.argv.includes('--appliquer') ? appliquer(fichier, opts) : analyser(fs.readFileSync(fichier, 'utf8'), opts);
  if (r.libres) console.log(`liaisons du composant passées par c (${r.libres.length}) : ${r.libres.join(', ')}`);
  if (r.imports) console.log(`imports réimportés : ${[...r.imports.keys()].join(', ') || 'aucun'}`);
  if (r.deTete && r.deTete.length) console.log(`déclarations de tête empruntées : ${r.deTete.join(', ')}`);
  if (r.refus.length) { console.log('REFUS :\n  ' + r.refus.join('\n  ')); process.exit(4); }
  if (r.ecrit) console.log('écrit', r.ecrit.join(' et '));
}
