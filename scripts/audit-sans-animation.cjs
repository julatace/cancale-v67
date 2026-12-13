#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  PLUS AUCUNE ANIMATION (13 déc. 2026, décision de Julien : « je veux qu'on n'ait plus d'animation »).
//  Récit : docs/passation/2026-12-13-sans-animation.md. Outil de retrait : scripts/retirer-animations.cjs.
//
//  Rouge s'il reste, dans l'app (src/, index.html, public/*.js|css|html) ou l'extension (vinted-sync-extension/) :
//    A. un bloc @keyframes ;
//    B. une déclaration CSS `transition*` / `animation*` dont la valeur n'est pas `none` (feuilles ET CSS écrit dans
//       des chaînes) ;
//    C. une clé de style JSX `transition` / `animation*` (`transition: '…'`) ;
//    D. `el.style.transition|animation = …` autre que 'none' ;
//    E. la Web Animations API (`.animate(`), les View Transitions (`startViewTransition`) ;
//    F. un défilement doux (`behavior: 'smooth'`, `scroll-behavior: smooth`) ;
//    G. une boucle requestAnimationFrame (une fonction qui se redemande elle-même) — sauf celle qui DESSINE une scène
//       3D interactive (son corps appelle `renderer.render(`) : dessiner l'image que le doigt tourne n'est pas une
//       animation ; une caméra qui vole ou un objet qui tombe, si ;
//    H. un `setInterval` qui tape un texte lettre par lettre (`.slice(0, i)` dans une minuterie).
//  Plus : I. le filet global est posé (couche natif de l'app ; feuilles de l'extension) ; J. le Stock 3D ne tourne pas
//  seul (`autoRotate` jamais vrai, pas d'inertie `enableDamping = true`).
//  LISTE BLANCHE : vide. Les commentaires sont retirés avant de chercher (on juge la règle, pas la prose).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');

const RACINE = process.env.AUDIT_RACINE || path.resolve(__dirname, '..');
const DOSSIERS = ['src', 'vinted-sync-extension', 'public'];
const EXT = /\.(css|js|jsx|mjs|html)$/;
const IGNORER = /(^|\/)(node_modules|dist|vendor)(\/|$)|\.min\.js$|pdf-lib|public\/(VRM-|marques|brands|exemple|mails|modeles)|\/i18n\//;

function lister(d, out) {
  let ents = []; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch (_) { return out; }
  for (const e of ents) {
    const p = path.join(d, e.name); const rel = path.relative(RACINE, p);
    if (IGNORER.test(rel)) continue;
    if (e.isDirectory()) lister(p, out); else if (EXT.test(e.name)) out.push(p);
  }
  return out;
}
const fichiers = DOSSIERS.flatMap((d) => lister(path.join(RACINE, d), []));
const idx = path.join(RACINE, 'index.html'); if (fs.existsSync(idx)) fichiers.push(idx);

// Retire les commentaires (/* … */ partout ; // … en JS hors chaînes simples ; <!-- … --> en HTML).
function sansCommentaires(t, ext) {
  t = t.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  if (ext !== '.css') t = t.replace(/(^|[^:'"`\\\w])\/\/[^\n]*/g, (m, a) => a + ' '.repeat(m.length - a.length));
  if (ext === '.html') t = t.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' '));
  return t;
}

const fautes = [];
const faute = (f, t, i, regle, extrait) => {
  const ligne = t.slice(0, i).split('\n').length;
  fautes.push(`${regle}  ${path.relative(RACINE, f)}:${ligne}  ${String(extrait).replace(/\s+/g, ' ').slice(0, 110)}`);
};

const VAL = "(?:[^;{}'\"`\\n<>]|\\$\\{[^}]*\\})+";
const RE_DECL = new RegExp(`(?<=^|[\\s;{"'\`])(?:-webkit-|-moz-)?(?:transition|animation)(?:-[a-z-]+)?\\s*:\\s*(${VAL})(?:;|(?=\\})|(?=["'\`]))`, 'g');

for (const f of fichiers) {
  const ext = path.extname(f);
  const t = sansCommentaires(fs.readFileSync(f, 'utf8'), ext);
  let m;
  const re = (r, regle, garde) => { r.lastIndex = 0; while ((m = r.exec(t))) { if (!garde || garde(m)) faute(f, t, m.index, regle, m[0]); } };
  re(/@(?:-webkit-|-moz-)?keyframes\s+[\w-]+/g, 'A @keyframes');
  re(RE_DECL, 'B déclaration', (x) => {
    const v = x[1].trim();
    if (/^none\b/.test(v)) return false;
    if (ext === '.css') return true;
    // En JS, une valeur CSS se reconnaît à une durée ou à un nom d'animation suivi d'une durée ; une expression JS non.
    if (/[?]|\|\||&&/.test(v)) return false;
    return /\d(ms|s)\b/.test(v) || /^[a-z-]+\s/.test(v) && /(ease|linear|cubic-bezier|infinite|both|forwards)/.test(v);
  });
  if (ext !== '.css') {
    re(/(?<![\w.$-])(?:transition|animation)(?:[A-Z][a-zA-Z]*)?\s*:\s*(?:'[^'\n]*'|"[^"\n]*"|`[^`]*`|[^,}\n]*\?\s*'[^'\n]*')/g, 'C clé de style', (x) => !/:\s*(['"`])none\1$/.test(x[0]) && !/:\s*(['"`])\1$/.test(x[0]));
    re(/\.style\.(?:transition|animation)[A-Za-z]*\s*=\s*([^;\n]+)/g, 'D .style', (x) => !/^\s*(['"])(none)?\1\s*$/.test(x[1]));
    re(/\.animate\s*\(\s*\[/g, 'E Web Animations');
    re(/\bstartViewTransition\b/g, 'E View Transitions');
    re(/behavior\s*:\s*[^,}\n]*['"`]smooth['"`]/g, 'F défilement doux');
    // G : boucles requestAnimationFrame qui font AVANCER quelque chose dans le TEMPS (progression = maintenant − départ,
    // sur une durée ou une courbe). Une boucle qui mesure la mise en page, ou suit un doigt posé, n'interpole rien.
    const reRaf = /requestAnimationFrame\s*\(\s*([A-Za-z_$][\w$]*)\s*\)/g; let r;
    const vus = new Set();
    while ((r = reRaf.exec(t))) {
      const nom = r[1];
      const reDef = new RegExp(`(?:function\\s+${nom}\\s*\\([^)]*\\)\\s*|\\b${nom}\\s*=\\s*(?:function\\s*)?(?:\\([^)]*\\)|[\\w$]+)\\s*=?>?\\s*)\\{`, 'g');
      let d;
      while ((d = reDef.exec(t))) {
        const ouv = d.index + d[0].length - 1; let n = 0, k = ouv;
        for (; k < t.length; k++) { if (t[k] === '{') n++; else if (t[k] === '}') { n--; if (!n) break; } }
        if (r.index < ouv || r.index > k) continue;          // l'appel n'est pas DANS le corps : pas une boucle
        const corps = t.slice(ouv, k);
        if (/renderer\.render\s*\(/.test(corps)) continue;   // la scène 3D interactive : dessiner n'est pas animer
        const temps = /performance\.now\(\)|Date\.now\(\)|\bt0\b|\bdebut\b|\bdepart\b/.test(corps);
        // une PROGRESSION : (maintenant − départ) / durée — l'interpolation, ce qui fait une animation
        const progression = /\(\s*[\w.$]+(?:\(\))?\s*-\s*[\w.$]+(?:\s*-\s*[\w.$]+)?\s*\)\s*\//.test(corps);
        if (temps && progression && !vus.has(r.index)) { vus.add(r.index); faute(f, t, r.index, 'G boucle rAF', corps.slice(0, 90)); }
      }
    }
    re(/setInterval\s*\([^]{0,160}?\.slice\(\s*0\s*,\s*i\s*\)/g, 'H texte tapé');
  }
  re(/(?<=^|[\s;{"'`])scroll-behavior\s*:\s*smooth/g, 'F scroll-behavior');
}

// I. Les filets globaux.
const lire = (p) => { try { return fs.readFileSync(path.join(RACINE, p), 'utf8'); } catch (_) { return ''; } };
const filet = /animation\s*:\s*none\s*!important[^}]*transition\s*:\s*none\s*!important|transition\s*:\s*none\s*!important[^}]*animation\s*:\s*none\s*!important/;
if (!filet.test(lire('src/natif/sans-animation.css'))) fautes.push('I filet  src/natif/sans-animation.css : `* { animation: none !important; transition: none !important }` absent');
if (!/sans-animation\.css/.test(lire('src/natif/index.js') + lire('src/natif/natif.css') + lire('src/main.jsx'))) fautes.push('I filet  src/natif/sans-animation.css n\'est importée nulle part');
if (!filet.test(lire('vinted-sync-extension/vrm-ui.js'))) fautes.push('I filet  vinted-sync-extension/vrm-ui.js : filet global absent des feuilles injectées');
if (!filet.test(lire('vinted-sync-extension/popup.html'))) fautes.push('I filet  vinted-sync-extension/popup.html : filet global absent');

// J. Le Stock 3D ne tourne pas seul.
const r3 = sansCommentaires(lire('src/Room3D.jsx'), '.jsx');
if (/autoRotate\s*=(?!=)(?!\s*false\b)/.test(r3)) fautes.push('J 3D  src/Room3D.jsx : autoRotate = true');
if (/enableDamping\s*=(?!=)(?!\s*false\b)/.test(r3)) fautes.push('J 3D  src/Room3D.jsx : enableDamping = true (inertie : la scène continue de tourner seule)');

console.log(`audit-sans-animation : ${fichiers.length} fichiers lus`);
if (fautes.length) {
  for (const x of fautes.slice(0, 400)) console.log('  ✗ ' + x);
  console.log(`\n✗ ${fautes.length} animation(s) restante(s) — décision du 13 déc. : plus aucune animation.`);
  process.exit(1);
}
console.log('✓ aucune animation (liste blanche vide)');
