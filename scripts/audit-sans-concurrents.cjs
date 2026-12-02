#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUCUN TEXTE MONTRÉ NE NOMME UN CONCURRENT (1er déc. 2026, ext. 5.478)
//  Julien : « ne montre jamais le nom des concurrents (Bleam, Vintex ou un autre) ».
//  Ce contrôle lit chaque TEXTE (chaînes, gabarits, texte JSX) de src/ et des
//  fichiers de l'extension (scripts, pages HTML, manifeste) — jamais les
//  commentaires, jamais un identifiant — et refuse un nom de concurrent dans un
//  texte qu'un vendeur peut lire : écran, info-bulle, aide, « Quoi de neuf »,
//  toutes les langues.
//  Restent permis : les CLÉS techniques (une chaîne d'un seul mot sans espace,
//  `bleam:luReponse`, `data-bleam-…`, un nom d'action) — elles ne s'affichent pas.
//  `RACINE=chemin` : la preuve sur un autre arbre (le code d'avant ⇒ rouge).
//  `--mutation` : un texte « comme Bleam » glissé dans une copie ⇒ rouge ; le
//  même nom dans un commentaire ou un identifiant ⇒ vert.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const { parse } = require('@babel/parser');
const RACINE = process.env.RACINE ? path.resolve(process.env.RACINE) : path.join(__dirname, '..');
const NOMS = ['Bleam', 'Vintex', 'Vintalyze', 'Vinbot', 'Vintmate', 'Upvint', 'Dotb'];
const RE = new RegExp(`(^|[^A-Za-z0-9_$-])(${NOMS.join('|')})(?![A-Za-z0-9_$-])`, 'i');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '\n   → ' + String(d).slice(0, 20000) : '')); } };

function fichiers(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const n of fs.readdirSync(dir)) {
    const p = path.join(dir, n);
    const st = fs.statSync(p);
    if (st.isDirectory()) { if (!/^(node_modules|dist|vendor|lib-tierces)$/.test(n)) fichiers(p, exts, out); }
    else if (exts.some((e) => n.endsWith(e)) && !/\.min\.js$/.test(n)) out.push(p);
  }
  return out;
}
// Une clé technique : un seul mot, sans espace (un texte montré a des espaces, ou commence par la majuscule du nom).
const estCle = (t) => !/\s/.test(t) && !new RegExp(`^(${NOMS.join('|')})$`).test(t.trim());
// Dans un gabarit HTML, les NOMS de balises et d'attributs ne se lisent pas ; leurs VALEURS (title, aria-label…) oui.
const sansBalises = (t) => t.replace(/<\/?[A-Za-z][\w-]*/g, ' ').replace(/\s[\w:-]+(?==)/g, ' ');
function textesJs(src, loader) {
  const out = [];
  let ast;
  try { ast = parse(src, { sourceType: 'unambiguous', plugins: loader === 'jsx' ? ['jsx'] : [], errorRecovery: true, allowReturnOutsideFunction: true }); } catch (e) { return { erreur: e.message }; }
  const voir = (n) => {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'StringLiteral') { if (!estCle(n.value)) out.push(n.value); }
    else if (n.type === 'TemplateElement') { const t = sansBalises(n.value.cooked || n.value.raw || ''); if (/\s/.test(t.trim()) || !estCle(t.trim())) out.push(t); }
    else if (n.type === 'JSXText') out.push(n.value);
    for (const k of Object.keys(n)) {
      if (k === 'leadingComments' || k === 'trailingComments' || k === 'innerComments' || k === 'loc') continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach(voir); else if (v && typeof v === 'object' && typeof v.type === 'string') voir(v);
    }
  };
  voir(ast.program);
  return { textes: out };
}
function trouverDans(p, src) {
  const t = [];
  if (/\.html?$/.test(p)) {
    const html = src.replace(/<!--[\s\S]*?-->/g, '');
    const scripts = [];
    const reste = html.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gi, (m, js) => { scripts.push(js); return ''; });
    t.push(sansBalises(reste));
    for (const js of scripts) { const r = textesJs(js, 'js'); if (r.textes) t.push(...r.textes); }
  } else if (/\.json$/.test(p)) {
    try { const walk = (v) => { if (typeof v === 'string') { if (!estCle(v)) t.push(v); } else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(JSON.parse(src)); } catch (_) { t.push(src); }
  } else {
    const r = textesJs(src, /\.jsx$/.test(p) ? 'jsx' : 'js');
    if (r.erreur) return { erreur: r.erreur };
    t.push(...r.textes);
  }
  return { trouves: t.filter((x) => RE.test(x)) };
}

if (process.argv.includes('--mutation')) {
  // La règle doit voir le nom dans un TEXTE, et seulement là.
  const cas = [
    ['texte simple', "const a = { fr: 'Message d’abord (comme Bleam)' };", true],
    ['gabarit HTML', 'const h = `<b title="Fait comme Vintex">x</b>`;', true],
    ['texte JSX', 'const C = () => <p>Rythme comme Vintex</p>;', true],
    ['commentaire', "// comme Bleam\nconst a = 'Message';", false],
    ['identifiant', 'function sequenceFavoriBleam() { return bleam.comptes; }', false],
    ['clé technique', "x.push(['bleam:luReponse', 1]); const o = { bleam: true }; const d = `<i data-bleam-x>ok</i>`;", false],
  ];
  for (const [nom, src, attendu] of cas) {
    const r = trouverDans(nom === 'texte JSX' ? 'x.jsx' : 'x.js', src);
    dit(!!(r.trouves && r.trouves.length) === attendu, `mutation · ${nom} : ${attendu ? 'vu (rouge)' : 'ignoré (vert)'}`, JSON.stringify(r));
  }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
}

const cibles = [
  ...fichiers(path.join(RACINE, 'src'), ['.js', '.jsx']),
  ...fichiers(path.join(RACINE, 'vinted-sync-extension'), ['.js', '.html', '.json']),
  ...fichiers(path.join(RACINE, 'public'), ['.html']),
];
const trouves = [], illisibles = [];
for (const p of cibles) {
  const src = fs.readFileSync(p, 'utf8');
  if (!new RegExp(NOMS.join('|'), 'i').test(src)) continue;
  const r = trouverDans(p, src);
  if (r.erreur) { illisibles.push(`${path.relative(RACINE, p)} : ${r.erreur.slice(0, 100)}`); continue; }
  for (const x of r.trouves) trouves.push(`${path.relative(RACINE, p)} : « ${x.replace(/\s+/g, ' ').trim().slice(0, 140)} »`);
}
dit(cibles.length > 50, `${cibles.length} fichiers lus (src/, l'extension, public/)`);
dit(illisibles.length === 0, 'chaque fichier qui contient un nom se lit (sinon pas de mesure)', illisibles.join('\n   '));
dit(trouves.length === 0, `aucun texte de l’app ni de l’extension ne nomme un concurrent (${NOMS.join(', ')})`, trouves.join('\n   '));
console.log(`\n${ok} ✅ · ${ko} ❌`);
process.exit(ko ? 1 : 0);
