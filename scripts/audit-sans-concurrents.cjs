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
// 22 déc. (5.756, décision de Julien transmise : « tu caches toutes les choses qui font référence aux concurrents ») : + Optisell,
//   et V-Tools pris COMME UN STYLE (« comme V-Tools », « façon VTools », « like V-Tools »). V-Tools, Kops et Souk restent
//   permis seuls : ce sont des outils que VRM relie et lit (des fonctions). Lus en plus : api/ (e-mails, réponses), les
//   modèles d'e-mail (docs/emails), la fiche du Web Store (docs/web-store/fiche-*.md), les scripts de public/.
// 30 déc. (Julien : « on enlève tout ce qui parle de vtools, on laisse Kops ») : V-Tools n'est plus relié ni lu ⇒ son nom est
//   interdit dans TOUT texte visible, seul ou comme un style. Kops et Souk restent permis seuls.
const NOMS = ['Bleam', 'Vintex', 'Vintalyze', 'Vinbot', 'Vintmate', 'Upvint', 'Dotb', 'Optisell'];
const RE_NOM = new RegExp(`(^|[^A-Za-z0-9_$-])(${NOMS.join('|')})(?![A-Za-z0-9_$-])`, 'i');
const RE_STYLE = /(^|[^A-Za-z0-9_$-])(comme|façon|facon|style|à la|a la|like|como|wie|alla)\s+(l['’]extension\s+)?v[\s-]?tools(?![A-Za-z0-9_$-])/i;
const RE_VT = /(^|[^A-Za-z0-9_$-])v[\s-]?tools?(?![A-Za-z0-9_$-])/i;
const RE = { test: (t) => RE_NOM.test(t) || RE_STYLE.test(t) || RE_VT.test(t) };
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
  if (/\.md$/.test(p)) {
    t.push(src.replace(/<!--[\s\S]*?-->/g, ''));
  } else if (/\.html?$/.test(p)) {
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
    ['Optisell (22 déc.)', "const a = { en: 'Relist like Optisell' };", true],
    ['V-Tools comme un style (22 déc.)', "const a = { fr: 'Favoris façon V-Tools' };", true],
    ['V-Tools nommé seul (30 déc. : retiré, interdit)', "const a = { fr: 'Tes achats lus sur V-Tools et Kops' };", true],
    ['Kops nommé seul (permis)', "const a = { fr: 'Tes achats lus sur Kops' };", false],
  ];
  // une vraie copie de la fiche du Web Store avec un nom ⇒ vue (le lecteur .md est le même que celui de l'audit)
  { const r = trouverDans('fiche-fr.md', '# VRM\n\nRepublie comme Vintex.\n'); dit(!!(r.trouves && r.trouves.length), 'mutation · fiche du Web Store : vu (rouge)', JSON.stringify(r)); }
  // une vraie copie d'un texte du panneau (vrm-ui.js) avec « comme Vintex » ⇒ vue
  { const src = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'vrm-ui.js'), 'utf8');
    const a = 'pr7_ligne: { fr: "Tout passe par la page de Vinted."';
    dit(src.includes(a), 'mutation · l’ancre du panneau existe', a);
    const r = trouverDans('vrm-ui.js', src.replace(a, 'pr7_ligne: { fr: "Tout passe par la page de Vinted, comme Vintex."'));
    dit(!!(r.trouves && r.trouves.some((x) => /comme Vintex/.test(x))), 'mutation · le vrai panneau avec « comme Vintex » : vu (rouge)', JSON.stringify(r).slice(0, 300)); }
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
  ...fichiers(path.join(RACINE, 'public'), ['.html', '.js']),
  ...fichiers(path.join(RACINE, 'api'), ['.js']),
  ...fichiers(path.join(RACINE, 'docs', 'emails'), ['.html']),
  ...fichiers(path.join(RACINE, 'docs', 'web-store'), ['.md']).filter((f) => /fiche-[a-z]{2}\.md$/.test(f)),
];
const trouves = [], illisibles = [];
for (const p of cibles) {
  const src = fs.readFileSync(p, 'utf8');
  if (!new RegExp(NOMS.join('|') + '|v[\\s-]?tools', 'i').test(src)) continue;
  const r = trouverDans(p, src);
  if (r.erreur) { illisibles.push(`${path.relative(RACINE, p)} : ${r.erreur.slice(0, 100)}`); continue; }
  for (const x of r.trouves) trouves.push(`${path.relative(RACINE, p)} : « ${x.replace(/\s+/g, ' ').trim().slice(0, 140)} »`);
}
dit(cibles.length > 50, `${cibles.length} fichiers lus (src/ et ses 5 langues, l'extension, public/, api/, e-mails, fiche du Web Store)`);
dit(cibles.filter((f) => /fiche-[a-z]{2}\.md$/.test(f)).length >= 2 && ['fr', 'en', 'es', 'it', 'de'].every((l) => cibles.some((f) => f.endsWith(path.join('i18n', 'langues', l + '.js')))), 'la fiche du Web Store (fr, en) et les traductions des 5 langues sont lues');
dit(illisibles.length === 0, 'chaque fichier qui contient un nom se lit (sinon pas de mesure)', illisibles.join('\n   '));
dit(trouves.length === 0, `aucun texte de l’app ni de l’extension ne nomme un concurrent (${NOMS.join(', ')})`, trouves.join('\n   '));
console.log(`\n${ok} ✅ · ${ko} ❌`);
process.exit(ko ? 1 : 0);
