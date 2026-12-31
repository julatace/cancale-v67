// ════════════════════════════════════════════════════════════════════════════════════════════════════════
// LES PIÈCES D'ÉCRANS, ÉCLATÉES AU BUILD (30 déc., v18-allege — budget-vitesse)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
// `src/ecrans/PiecesEcrans.jsx` (28 pièces sorties d'App.jsx le 28 déc. : lignes de ventes, conversations, fil,
// répartitions, Bien démarrer, CGV…) est UN module : Ma journée, Ventes, Annonces, Achats, Messages et E-mails en
// téléchargeaient les ≈ 19 Ko compressés à l'ouverture pour une ou deux pièces chacun (couverture : 93 % jamais
// exécutés). Au BUILD seulement (vite.config.js, `piecesEclatees`), comme les sections de Comptabilite : le dépôt
// NE CHANGE PAS (les balises de découpe d'App.jsx et les audits le lisent tel quel), `vite dev` le sert tel quel.
// Le fichier livré devient un « relais » :
//   · chaque groupe de déclarations de tête qui se lisent l'une l'autre (composante fortement connexe) part dans
//     son module (`PiecesEcrans.piece<N>.jsx`, même dossier : les chemins relatifs ne bougent pas), avec ses seuls
//     imports, et importe des autres groupes ce qu'il lit — même texte, même ordre ;
//   · le relais ré-exporte chaque pièce de son module : les écrans importent toujours `./PiecesEcrans.jsx` ;
//   · un import qui a un effet à l'évaluation (ou des feuilles de style) RESTE importé, nu, par le relais, à sa
//     place (la règle de scripts/_sections-differees.cjs `examinerModule`) : rien n'est évalué plus tard qu'avant,
//     la cascade ne bouge pas ; un import « nu » (le français d'une entrée) reste en tête.
//   · une déclaration dont l'évaluation fait quelque chose (`const x = creer()`, hors constructions connues) : son
//     module est importé, nu, par le relais — il s'évalue au même moment qu'avant.
// Refusé (le fichier reste d'un seul tenant, et le build le dit) : une instruction de tête qui n'est ni un import,
// ni une fonction, ni une classe, ni un `const`, ni une liste d'export ; un `let`/`var` ; `import.meta` ; un nom
// exporté par défaut ; un `export … from`.
// La garde : scripts/audit-pieces-eclatees.cjs.
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const SUFFIXE = '.piece';
// Les fichiers éclatés (chemins depuis la racine).
// (30 déc.) PiecesEcrans, puis les modules du morceau App dont App.jsx (ou ce qu'il importe au démarrage) ne lit qu'une partie —
// mesuré (scripts : composition du build, couverture des 8 écrans du banc) : le reste part avec les écrans qui le lisent.
const FICHIERS = ['src/ecrans/PiecesEcrans.jsx',
  'src/agir/Agir.jsx', 'src/publierPartout.js', 'src/ficheProduit.js', 'src/fournisseurs.js', 'src/reglagesAutoLigne.js', 'src/extension/peutFaire.js',
  'src/lotsAchetes.js', 'src/pays.js', 'src/achatsSourcing.js', 'src/relierBoite.js', 'src/microEntreprise.js', 'src/inventaire.js', 'src/natif/Jeu.jsx',
  'src/parametres/categories.js', 'src/RepubProgramme.jsx', 'src/ventesJours.js', 'src/emballages.js', 'src/offresSures.js', 'src/stockSortie.js',
  'src/arriveeAchat.js', 'src/parcoursNouveau/regle.js', 'src/publier/pretRobot.js', 'src/vuesFavoris.js', 'src/retirerPartout.js', 'src/vacancesPartout.js',
  'src/controleNuit.js', 'src/stockEtageres.js', 'src/discretion.js', 'src/messagesLisibles.js', 'src/scanUniversel.js', 'src/douchette.js', 'src/reglesAuto.js',
  'src/suiviMessagerieVinted.js', 'src/offresVinted.js', 'src/design/carteChiffres.js', 'src/comptesEntreprise.js', 'src/journalNotifs.js',
  'src/publierAilleurs.js', 'src/etiquetage/modeles.js', 'src/urssafPrecompte.js', 'src/vintedPro.js', 'src/venteAchatKops.js', 'src/vendrePlus.js',
  'src/achats/filtresAchats.js', 'src/fusionFiches.js'];

function babel(R) {
  return { parser: require(path.join(R, 'node_modules', '@babel', 'parser')), traverse: require(path.join(R, 'node_modules', '@babel', 'traverse')).default };
}

// Tarjan : les composantes fortement connexes d'un graphe { i: Set(j) }, dans l'ordre (une composante après celles qu'elle lit).
function composantes(n, succ) {
  let index = 0; const idx = new Array(n).fill(-1), low = new Array(n).fill(0), surPile = new Array(n).fill(false), pile = [], out = [];
  const visiter = (v0) => {
    const travail = [[v0, 0]];
    idx[v0] = low[v0] = index++; pile.push(v0); surPile[v0] = true;
    while (travail.length) {
      const top = travail[travail.length - 1]; const [v] = top; const voisins = [...succ[v]];
      if (top[1] < voisins.length) {
        const w = voisins[top[1]++];
        if (idx[w] === -1) { idx[w] = low[w] = index++; pile.push(w); surPile[w] = true; travail.push([w, 0]); }
        else if (surPile[w]) low[v] = Math.min(low[v], idx[w]);
      } else {
        travail.pop();
        if (travail.length) { const u = travail[travail.length - 1][0]; low[u] = Math.min(low[u], low[v]); }
        if (low[v] === idx[v]) { const c = []; let w; do { w = pile.pop(); surPile[w] = false; c.push(w); } while (w !== v); out.push(c.sort((a, b) => a - b)); }
      }
    }
  };
  for (let v = 0; v < n; v++) if (idx[v] === -1) visiter(v);
  return out;
}

// Éclate `src` (le texte du fichier `fichier`, tel que le build le reçoit). Rend
// { code, modules: Map(cheminAbsolu -> code), refus: [raisons], groupes: [[noms]] } ; `modules` vide ⇒ rien d'éclaté.
function eclater(R, fichier, src, opts = {}) {
  const { parser, traverse } = babel(R);
  const S = opts.sections || require(path.join(R, 'scripts', '_sections-differees.cjs'));
  const refus = [];
  const rien = (raison) => { refus.push(raison); return { code: src, modules: new Map(), refus, groupes: [] }; };
  let ast;
  try { ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx'] }); } catch (e) { return rien('illisible : ' + e.message); }
  if (/\bimport\.meta\b/.test(src)) return rien('import.meta');
  const body = ast.program.body;
  const decl = [];          // { i, noms: [..], s }
  const imports = [];       // { s, nu: bool }
  const exportes = [];      // [local, exporte]
  for (const s of body) {
    if (s.type === 'ImportDeclaration') { if (s.importKind === 'type') continue; imports.push(s); continue; }
    if (s.type === 'ExportNamedDeclaration' && !s.declaration) {
      if (s.source) return rien('export … from (ligne ' + s.loc.start.line + ')');
      for (const sp of s.specifiers) { if (sp.type !== 'ExportSpecifier') return rien('export inconnu'); exportes.push([sp.local.name, sp.exported.name || sp.exported.value]); }
      continue;
    }
    let d = s; let exporte = false;
    if (s.type === 'ExportNamedDeclaration') { d = s.declaration; exporte = true; }
    if (d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') { decl.push({ s, noms: [d.id.name] }); if (exporte) exportes.push([d.id.name, d.id.name]); continue; }
    if (d.type === 'VariableDeclaration') {
      if (d.kind !== 'const') return rien(d.kind + ' en tête (ligne ' + s.loc.start.line + ') : un état partagé ne se coupe pas');
      const noms = [];
      for (const v of d.declarations) { if (v.id.type !== 'Identifier') return rien('déstructuration en tête (ligne ' + s.loc.start.line + ')'); noms.push(v.id.name); }
      decl.push({ s, noms }); if (exporte) for (const n of noms) exportes.push([n, n]);
      continue;
    }
    return rien(s.type + ' en tête (ligne ' + s.loc.start.line + ')');
  }
  if (!exportes.length) return rien('rien d’exporté');
  const declDe = new Map(); decl.forEach((x, i) => x.noms.forEach((n) => declDe.set(n, i)));
  const importDe = new Map();   // nom local -> { s, sp }
  for (const s of imports) for (const sp of s.specifiers) importDe.set(sp.local.name, { s, sp });
  // Les lectures : chaque identifiant lu dont la liaison est de tête (une déclaration ou un import).
  const succ = decl.map(() => new Set());
  const importsLus = decl.map(() => new Set());
  const jsx = decl.map(() => false);
  const instr = (p) => { let q = p; while (q.parentPath && q.parentPath.node !== ast.program) q = q.parentPath; return q.node; };
  const indexDe = new Map(); decl.forEach((x, i) => indexDe.set(x.s, i));
  traverse(ast, {
    ReferencedIdentifier(p) {
      const nom = p.node.name; if (!nom) return;
      const b = p.scope.getBinding(nom);
      if (!b || b.scope.block !== ast.program) return;
      const i = indexDe.get(instr(p)); if (i == null) return;
      if (declDe.has(nom)) { const j = declDe.get(nom); if (j !== i) succ[i].add(j); }
      else if (importDe.has(nom)) importsLus[i].add(nom);
    },
    JSXElement(p) { const i = indexDe.get(instr(p)); if (i != null) jsx[i] = true; },
    JSXFragment(p) { const i = indexDe.get(instr(p)); if (i != null) jsx[i] = true; },
  });
  for (const [loc] of exportes) if (!declDe.has(loc)) return rien('exporté sans déclaration de tête : ' + loc);
  const comps = composantes(decl.length, succ);
  const groupeDe = new Array(decl.length); comps.forEach((c, g) => c.forEach((i) => { groupeDe[i] = g; }));
  const dir = path.dirname(fichier), base = path.basename(fichier).replace(/\.(m?jsx?)$/, '');
  const ext = (path.extname(fichier) || '.jsx');
  const nomModule = (g) => `${base}${SUFFIXE}${g}${ext}`;
  // Ce que chaque groupe doit exporter : ce que les autres groupes lisent, ce que le relais ré-exporte.
  const aExporter = comps.map(() => new Set());
  decl.forEach((x, i) => succ[i].forEach((j) => { if (groupeDe[j] !== groupeDe[i]) decl[j].noms.forEach((n) => aExporter[groupeDe[j]].add(n)); }));
  for (const [loc] of exportes) aExporter[groupeDe[declDe.get(loc)]].add(loc);
  const texte = (n) => src.slice(n.start, n.end);
  const specTexte = (sp) => (sp.type === 'ImportDefaultSpecifier' ? { def: sp.local.name } : sp.type === 'ImportNamespaceSpecifier' ? { ns: sp.local.name }
    : { nom: (sp.imported.name || sp.imported.value) === sp.local.name ? sp.local.name : `${sp.imported.type === 'StringLiteral' ? JSON.stringify(sp.imported.value) : sp.imported.name} as ${sp.local.name}` });
  const modules = new Map();
  comps.forEach((c, g) => {
    const lus = new Set(); let avecJsx = false; c.forEach((i) => { importsLus[i].forEach((n) => lus.add(n)); if (jsx[i]) avecJsx = true; });
    const lignes = [];
    for (const s of imports) {
      const sps = s.specifiers.filter((sp) => lus.has(sp.local.name) || (avecJsx && sp.type === 'ImportDefaultSpecifier' && sp.local.name === 'React' && s.source.value === 'react'));
      if (!sps.length) continue;
      const t = sps.map(specTexte);
      const def = t.find((x) => x.def), ns = t.find((x) => x.ns), noms = t.filter((x) => x.nom).map((x) => x.nom);
      const parts = []; if (def) parts.push(def.def); if (ns) parts.push('* as ' + ns.ns); if (noms.length) parts.push('{ ' + noms.join(', ') + ' }');
      lignes.push(`import ${parts.join(', ')} from ${JSON.stringify(s.source.value)};`);
    }
    // des autres groupes : ce que celui-ci lit
    const deps = new Map();
    c.forEach((i) => succ[i].forEach((j) => { const h = groupeDe[j]; if (h === g) return; if (!deps.has(h)) deps.set(h, new Set()); decl[j].noms.forEach((n) => deps.get(h).add(n)); }));
    for (const [h, noms] of [...deps].sort((a, b) => a[0] - b[0])) lignes.push(`import { ${[...noms].join(', ')} } from ${JSON.stringify('./' + nomModule(h))};`);
    for (const i of c) lignes.push(texte(decl[i].s).replace(/^export\s+/, ''));
    if (aExporter[g].size) lignes.push(`export { ${[...aExporter[g]].join(', ')} };`);
    modules.set(path.join(dir, nomModule(g)), lignes.join('\n') + '\n');
  });
  // Le relais : les imports nus (le français d'une entrée) et ceux qui ont un effet / des feuilles de style, à leur place ;
  // puis la ré-exportation de chaque pièce.
  const cache = opts.cache || new Map();
  const dejaEvalues = opts.dejaEvalues || (S.grapheDemarrage ? S.grapheDemarrage(R, cache) : new Set());
  const relais = [];
  const resoudre = (spec) => { const b = path.resolve(dir, spec.split('?')[0]); for (const e of ['', '.js', '.jsx', '.mjs', '/index.js', '/index.jsx']) { try { if (fs.statSync(b + e).isFile()) return b + e; } catch (_) {} } return null; };
  const gardes = [];
  for (const s of imports) {
    const v = s.source.value;
    if (!s.specifiers.length) { relais.push(`import ${JSON.stringify(v)};`); gardes.push(v + ' (nu)'); continue; }
    if (!v.startsWith('.')) { if (!/^react(-dom)?(\/|$)/.test(v)) { relais.push(`import ${JSON.stringify(v)};`); gardes.push(v); } continue; }
    const f = resoudre(v);
    if (!f) { relais.push(`import ${JSON.stringify(v)};`); gardes.push(v + ' (introuvable)'); continue; }
    if (dejaEvalues.has(f)) continue;
    const ex = S.examinerModule(R, f, new Set(), cache, dejaEvalues);
    if (!ex.pur) { relais.push(`import ${JSON.stringify(v)};`); gardes.push(v); continue; }
    for (const css of ex.css) { let r = path.relative(dir, css).split(path.sep).join('/'); if (!r.startsWith('.')) r = './' + r; relais.push(`import ${JSON.stringify(r)};`); gardes.push(r); }
  }
  // Une déclaration dont l'évaluation fait quelque chose (un appel qui n'est pas connu pour seulement construire : la règle
  // `instrPure` de scripts/_sections-differees.cjs) : son module est importé, nu, par le relais — évalué quand avant.
  const aEffet = new Set();
  decl.forEach((x, i) => { if (!S.instrPure(x.s)) aEffet.add(groupeDe[i]); });
  for (const g of [...aEffet].sort((a, b) => a - b)) { relais.push(`import ${JSON.stringify('./' + nomModule(g))};`); gardes.push(nomModule(g) + ' (évaluation)'); }
  const parGroupe = new Map();
  for (const [loc, ex] of exportes) { const g = groupeDe[declDe.get(loc)]; if (!parGroupe.has(g)) parGroupe.set(g, []); parGroupe.get(g).push(loc === ex ? loc : `${loc} as ${ex}`); }
  for (const [g, l] of [...parGroupe].sort((a, b) => a[0] - b[0])) relais.push(`export { ${l.join(', ')} } from ${JSON.stringify('./' + nomModule(g))};`);
  const vusR = new Set(); const relaisSeul = relais.filter((l) => (vusR.has(l) ? false : (vusR.add(l), true)));
  return { code: relaisSeul.join('\n') + '\n', modules, refus, groupes: comps.map((c) => c.flatMap((i) => decl[i].noms)), gardes, aEffet: [...aEffet].map(nomModule) };
}

module.exports = { eclater, FICHIERS, SUFFIXE, composantes };
