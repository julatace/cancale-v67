#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  RETIRER LES ANIMATIONS À LA SOURCE (13 déc. 2026, décision de Julien : « je veux qu'on n'ait plus d'animation »).
//  Récit : docs/passation/2026-12-13-sans-animation.md. Garde : scripts/audit-sans-animation.cjs.
//
//  Outil de passage UNIQUE (relançable : il ne trouve plus rien à faire), sur le texte des feuilles de style ET du CSS
//  écrit dans des chaînes (JS, JSX, HTML) :
//    · les blocs @keyframes partent ;
//    · une déclaration `transition*` part ;
//    · une déclaration `animation*` part — mais si l'animation GARDAIT sa dernière image (forwards / both), cette
//      dernière image est posée à sa place : l'état final s'affiche d'un coup, rien ne disparaît ;
//    · `scroll-behavior: smooth` part.
//  Les objets de style JSX (`transition: '…'`) et le mouvement en JS se retirent à la main (le diff les montre).
//  Usage : node scripts/retirer-animations.cjs [--sec] fichiers…   (--sec : rien n'est écrit, on compte)
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs');

const sec = process.argv.includes('--sec');
const fichiers = process.argv.slice(2).filter((a) => !a.startsWith('--'));

// Trouve l'accolade fermante qui répond à celle en `i` (texte[i] === '{').
function fermante(t, i) {
  let n = 0;
  for (let k = i; k < t.length; k++) {
    if (t[k] === '{') n++;
    else if (t[k] === '}') { n--; if (n === 0) return k; }
  }
  return -1;
}

const RE_KF = /@(?:-webkit-|-moz-)?keyframes\s+([\w-]+)\s*\{/g;

// Les images clés de toute la base : nom → déclarations de la DERNIÈRE image (100 % / to), ou ''.
function lireKeyframes(t, carte) {
  RE_KF.lastIndex = 0; let m;
  while ((m = RE_KF.exec(t))) {
    const ouv = m.index + m[0].length - 1; const fin = fermante(t, ouv); if (fin < 0) continue;
    const corps = t.slice(ouv + 1, fin);
    let dernier = '';
    const re = /([^{}]+)\{([^{}]*)\}/g; let f;
    while ((f = re.exec(corps))) {
      const sels = f[1].split(',').map((s) => s.trim().toLowerCase());
      if (sels.includes('to') || sels.includes('100%')) dernier = f[2].trim();
    }
    if (!carte.has(m[1])) carte.set(m[1], dernier);
  }
}

function retirerKeyframes(t) {
  let out = ''; let i = 0; RE_KF.lastIndex = 0; let m; let n = 0;
  while ((m = RE_KF.exec(t))) {
    const ouv = m.index + m[0].length - 1; const fin = fermante(t, ouv); if (fin < 0) continue;
    out += t.slice(i, m.index); i = fin + 1; RE_KF.lastIndex = fin + 1; n++;
  }
  return { t: out + t.slice(i), n };
}

// Une déclaration CSS : propriété, deux-points, une valeur SANS guillemet (un objet JS `transition: 'x'` ou
// `transition: { … }` n'est pas une déclaration CSS), qui finit par `;`, `}` ou la fin de la chaîne (`"`/`'`/`` ` ``
// d'un attribut style ou d'une chaîne JS courte : le guillemet reste).
const VAL = "(?:[^;{}'\"`\\n<>]|\\$\\{[^}]*\\})+";
const RE_DECL = new RegExp(`((?<=^|[\\s;{"'\`]))((?:-webkit-|-moz-)?(transition|animation)(?:-[a-z-]+)?)\\s*:\\s*(${VAL})(?:!important\\s*)?(;|(?=\\})|(?=["'\`]))`, 'g');
const RE_SMOOTH = /((?<=^|[\s;{"'`]))scroll-behavior\s*:\s*smooth\s*(?:!important\s*)?(;|(?=\})|(?=["'`]))/g;

function blocAutour(t, i) {
  const a = t.lastIndexOf('{', i); const b = t.indexOf('}', i);
  return t.slice(a < 0 ? 0 : a, b < 0 ? t.length : b);
}

function traiter(t, kf) {
  let n = 0;
  t = t.replace(RE_DECL, (tout, avant, prop, famille, valeur, fin, pos, texte) => {
    const v = String(valeur || '').trim();
    // Le JS qui lit ou écrit `.style.transition = …` n'est pas du CSS : intact (retiré à la main).
    if (/\.\s*$/.test(texte.slice(Math.max(0, pos - 2), pos + avant.length))) return tout;
    // Fin sur un guillemet : seulement une vraie valeur CSS (une durée), jamais une expression JS.
    if (fin === '' && /["'`]/.test(texte[pos + tout.length] || '') && !/\d(ms|s)\b|^none$/.test(v)) return tout;
    if (/[?(]|\|\||&&/.test(v.replace(/\$\{[^}]*\}/g, '').replace(/(cubic-bezier|var|steps|calc|linear)\([^)]*\)/g, ''))) return tout;
    if (process.env.MONTRE) console.log('   ', JSON.stringify(tout.slice(0, 110)));
    if (/^none\b/.test(v)) return tout;   // « none » n'anime rien (les filets en vivent) : gardé
    n++;
    if (famille === 'transition') return avant;
    // animation : garde-t-elle sa dernière image ?
    const bloc = blocAutour(texte, pos);
    const remplit = /(^|[\s,])(forwards|both)([\s,]|$)/.test(v) && (prop.endsWith('animation') || prop.endsWith('animation-fill-mode'))
      || (/animation(-name)?$/.test(prop) && /animation-fill-mode\s*:\s*(forwards|both)/.test(bloc));
    if (!remplit || !/animation(-name)?$/.test(prop)) return avant;
    // Une animation qui ATTEND (délai ≥ 0,4 s) sert de minuterie (« apparaît après 3 s », « s'efface après 2 s ») :
    // poser sa dernière image changerait le sens. Laissée, dite : à faire à la main.
    const delais = v.split(',').map((x) => (x.match(/-?[\d.]+m?s\b/g) || [])[1]).filter(Boolean)
      .concat((bloc.match(/animation-delay\s*:\s*([^;}]+)/) || [, ''])[1].match(/-?[\d.]+m?s\b/g) || []);
    const ms = (x) => (x.endsWith('ms') ? parseFloat(x) : parseFloat(x) * 1000);
    const durees = v.split(',').map((x) => (x.match(/-?[\d.]+m?s\b/g) || [])[0]).filter(Boolean);
    // Une chorégraphie (délais de démonstration < 5 s) ⇒ son image finale ; une MINUTERIE (durée ≤ 1 ms, ou délai ≥ 5 s)
    // ⇒ à la main (minuterie JS), dite.
    if (delais.some((d) => ms(d) >= 5000) || durees.some((d) => ms(d) <= 1)) { n--; aLaMain.push(`${tout.slice(0, 120)}`); return tout; }
    const noms = v.split(',').map((s) => s.trim().split(/\s+/).find((mot) => kf.has(mot))).filter(Boolean);
    const finale = noms.map((nm) => kf.get(nm)).filter(Boolean).join(';').replace(/;+/g, ';').replace(/^;|;$/g, '');
    if (process.env.MONTRE_FIN) console.log('    fin:', JSON.stringify(blocAutour(texte, pos).slice(0, 160)), '⇒', finale);
    return finale ? `${avant}${finale}${fin === ';' ? ';' : ''}` : avant;
  });
  t = t.replace(RE_SMOOTH, (tout, avant) => { n++; return avant; });
  const r = retirerKeyframes(t); n += r.n;
  return { t: r.t, n };
}

const kf = new Map();
const aLaMain = [];
const textes = fichiers.map((f) => [f, fs.readFileSync(f, 'utf8')]);
for (const [, t] of textes) lireKeyframes(t, kf);
let total = 0;
for (const [f, t] of textes) {
  const r = traiter(t, kf);
  if (r.n) { total += r.n; console.log(`${String(r.n).padStart(4)}  ${f}`); if (!sec) fs.writeFileSync(f, r.t); }
}
for (const x of aLaMain) console.log('  À LA MAIN :', JSON.stringify(x));
console.log(`${total} retraits${sec ? ' (à sec)' : ''}`);
module.exports = { traiter, lireKeyframes };

// ── DEUXIÈME PASSE (13 déc.) : « mouvement réduit » devient LA règle ─────────────────────────────────────────────
// Les blocs `@media (prefers-reduced-motion: reduce)` portaient la variante FIXE conçue pour qui coupe le mouvement
// (images fixes au lieu du film, scène finale…) : ils s'appliquent désormais toujours (dépliés, même place, même
// ordre). Les blocs `no-preference` (du mouvement seulement) partent. Une requête combinée garde son autre moitié.
function deplierReduit(t) {
  const re = /@media\s*([^{;]*?)\(\s*prefers-reduced-motion\s*(?::\s*(reduce|no-preference)\s*)?\)([^{;]*?)\{/g;
  let out = '', i = 0, m, n = 0;
  while ((m = re.exec(t))) {
    const ouv = m.index + m[0].length - 1; const fin = fermante(t, ouv); if (fin < 0) continue;
    const reduit = (m[2] || 'reduce') === 'reduce';
    const reste = (m[1] + m[3]).replace(/\band\b/g, ' ').replace(/\s+/g, ' ').trim();
    let rempl = '';
    if (reduit) rempl = reste ? `@media ${reste} {${t.slice(ouv + 1, fin)}}` : t.slice(ouv + 1, fin);
    out += t.slice(i, m.index) + rempl; i = fin + 1; re.lastIndex = fin + 1; n++;
  }
  return { t: out + t.slice(i), n };
}
if (require.main === module && process.env.DEPLIER) {
  let tot = 0;
  for (const f of fichiers) {
    const t = fs.readFileSync(f, 'utf8'); const r = deplierReduit(t);
    if (r.n) { tot += r.n; if (!sec) fs.writeFileSync(f, r.t); }
  }
  console.log(`${tot} blocs « mouvement réduit » dépliés ou retirés${sec ? ' (à sec)' : ''}`);
}
module.exports.deplierReduit = deplierReduit;
