// ════════════════════════════════════════════════════════════════════════════
//  LES SÉLECTEURS DE LA FEUILLE, ÉLARGIS (10 déc. 2026, lot chargement-rapide — retrait du CSS mort)
//
//  Pour savoir si une règle de src/**/*.css sert quelque part, on ne juge PAS son sélecteur exact (il dépend de l'état : un
//  survol, une liste vide, une rangée choisie, un iPhone) : on juge une version ÉLARGIE, qui trouve un élément dès que le
//  COMPOSANT visé est rendu, dans n'importe quel état. Élargir ne fait que garder PLUS de règles (prudence) :
//   · html, body, :root (drapeaux de la racine : thème, appareil, PWA, démarrage) : retirés, avec leur combinateur ;
//   · pseudo-éléments, pseudo-classes d'état (:hover, :checked…), de structure (:first-child, :empty…), :not(), :has() :
//     retirés ; :is()/:where() : gardés, leurs arguments élargis (un argument qui devient « tout » rend le tout « tout ») ;
//   · attributs : retirés quand le composé garde une classe, un id ou une balise ; sinon la seule PRÉSENCE du premier ;
//   · classes : UNE par composé, la première qui n'a pas l'air d'un état (is-, has-, sans-, actif…) ; une classe posée par du
//     code impératif (classList, .className =, setAttribute('class'…)) n'est jamais exigée ;
//   · « A + B », « A ~ B » : A retiré (seul B est exigé) ; « A > B » devient « A B ».
//  Un sélecteur qui ne garde plus rien devient « * » (sert toujours). Un sélecteur illisible ici : gardé (« * »).
//  Une règle est identifiée par fichier:ligne:colonne de son début dans le source (stable tant que le fichier n'a pas bougé).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..');
const postcss = require(path.join(RACINE, 'node_modules', 'postcss'));

const ETAT = /^(is|est|has|a|avec|sans|en|non|pas|on|off|mode|etat|sel|actif|active|open|ouvert|ouverte|choisi|choisie|selected|disabled|vide|plein|pleine|focus|current|courant|courante|hover|touche|vu|lu|anim|entree|sortie|visible|cache|cachee|ferme|fermee|nouveau|nouvelle|chargement|charge|pret|prete)(-|$)/i;

// Préfixes trop larges pour dire « une classe construite » (tout le design les porte).
const NAMESPACES = ['vrm-', 'VRM-', 'vrm_', 'is-'];

function marcher(d, re, out = []) {
  if (!fs.existsSync(d)) return out;
  for (const f of fs.readdirSync(d)) {
    if (f === 'node_modules' || f.startsWith('.')) continue;
    const p = path.join(d, f); const st = fs.statSync(p);
    if (st.isDirectory()) marcher(p, re, out); else if (re.test(f)) out.push(p);
  }
  return out;
}

// Classes posées par du code IMPÉRATIF (hors JSX déclaratif) : elles sont un ÉTAT, jamais exigées.
function classesImperatives() {
  const fichiers = [
    ...marcher(path.join(RACINE, 'src'), /\.(jsx?|mjs|tsx?)$/),
    ...marcher(path.join(RACINE, 'public'), /\.(js|mjs|html)$/),
    path.join(RACINE, 'index.html'),
  ].filter((f) => fs.existsSync(f));
  const out = new Set();
  const chaines = (s) => { for (const m of s.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)) for (const c of m[2].split(/[\s,]+/)) if (/^-?[A-Za-z_][\w-]*$/.test(c)) out.add(c); };
  for (const f of fichiers) {
    const t = fs.readFileSync(f, 'utf8');
    for (const m of t.matchAll(/classList\s*\.\s*(?:add|remove|toggle|replace|contains)\s*\(([^)]{0,400})\)/g)) chaines(m[1]);
    for (const m of t.matchAll(/\.className\s*(?:\+?=)\s*([^;\n]{0,400})/g)) chaines(m[1]);
    for (const m of t.matchAll(/setAttribute\s*\(\s*['"]class['"]\s*,([^)]{0,400})\)/g)) chaines(m[1]);
    for (const m of t.matchAll(/\.classList\s*=\s*([^;\n]{0,400})/g)) chaines(m[1]);
    // les ATTRIBUTS posés par du code (préfixés « @ ») : setAttribute('x'…), toggleAttribute, dataset.x = …
    for (const m of t.matchAll(/(?:setAttribute|toggleAttribute|removeAttribute)\s*\(\s*['"]([\w-]+)['"]/g)) out.add('@' + m[1].toLowerCase());
    for (const m of t.matchAll(/dataset\s*(?:\.\s*([A-Za-z]\w*)|\[\s*['"]([\w-]+)['"]\s*\])/g)) { const n = m[1] || m[2]; out.add('@data-' + n.replace(/[A-Z]/g, (x) => '-' + x.toLowerCase())); }
    // les PRÉFIXES CONSTRUITS (préfixés « ^ ») : `'vrm-day-' + x`, `` `n-v3-${x}` `` — la classe exacte dépend d'une donnée.
    for (const m of t.matchAll(/(['"`])([\w -]*?[\w]*[-_])\1\s*\+/g)) out.add('^' + m[2].split(' ').pop());
    for (const m of t.matchAll(/([A-Za-z_][\w-]*[-_])\$\{/g)) out.add('^' + m[1]);
  }
  for (const p of NAMESPACES) out.delete('^' + p);
  for (const x of [...out]) if (x[0] === '^' && x.length < 3) out.delete(x);
  return out;
}

// ── Découpe d'un sélecteur (sous-ensemble suffisant de la grammaire) ───────────────────────────────────────
function lireIdent(s, i) { let j = i; while (j < s.length) { const c = s[j]; if (c === '\\') { j += 2; continue; } if (/[\w-]/.test(c) || c.charCodeAt(0) > 127) { j++; continue; } break; } return j; }
function lireParens(s, i) { let n = 0, j = i; for (; j < s.length; j++) { const c = s[j]; if (c === '\\') { j++; continue; } if (c === '"' || c === "'") { const q = c; j++; while (j < s.length && s[j] !== q) { if (s[j] === '\\') j++; j++; } continue; } if (c === '(') n++; else if (c === ')') { n--; if (!n) return j + 1; } } throw new Error('parenthèse'); }
function decouperListe(s) { const out = []; let n = 0, b = 0, d = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '\\') { i++; continue; } if (c === '"' || c === "'") { const q = c; i++; while (i < s.length && s[i] !== q) { if (s[i] === '\\') i++; i++; } continue; } if (c === '(') n++; else if (c === ')') n--; else if (c === '[') b++; else if (c === ']') b--; else if (c === ',' && !n && !b) { out.push(s.slice(d, i)); d = i + 1; } } out.push(s.slice(d)); return out.map((x) => x.trim()).filter(Boolean); }
// → [{ comb: ' ' | '>' | '+' | '~' | null, parts: [{t:'tag'|'univ'|'id'|'class'|'attr'|'pc'|'pe', v, nom, args}] }]
function decouper(sel) {
  const out = []; let i = 0, comb = null, cur = null; const s = sel.trim();
  const neuf = () => { cur = { comb, parts: [] }; out.push(cur); comb = null; };
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c) || c === '>' || c === '+' || c === '~') {
      let k = null; while (i < s.length && (/\s/.test(s[i]) || s[i] === '>' || s[i] === '+' || s[i] === '~')) { if (s[i] !== ' ' && !/\s/.test(s[i])) k = s[i]; i++; }
      if (cur) { comb = k || ' '; cur = null; } else if (k) comb = k;
      continue;
    }
    if (!cur) neuf();
    if (c === '*') { cur.parts.push({ t: 'univ', v: '*' }); i++; continue; }
    if (c === '.') { const j = lireIdent(s, i + 1); cur.parts.push({ t: 'class', v: s.slice(i, j), nom: s.slice(i + 1, j).replace(/\\(.)/g, '$1') }); i = j; continue; }
    if (c === '#') { const j = lireIdent(s, i + 1); cur.parts.push({ t: 'id', v: s.slice(i, j) }); i = j; continue; }
    if (c === '[') { let j = i + 1; while (j < s.length && s[j] !== ']') { if (s[j] === '"' || s[j] === "'") { const q = s[j]; j++; while (j < s.length && s[j] !== q) { if (s[j] === '\\') j++; j++; } } j++; } const brut = s.slice(i, j + 1); const nom = (brut.slice(1).match(/^\s*([\w-]+(?:\|[\w-]+)?)/) || [])[1]; if (!nom) throw new Error('attribut'); cur.parts.push({ t: 'attr', v: brut, nom }); i = j + 1; continue; }
    if (c === ':') { const pe = s[i + 1] === ':'; const j0 = i + (pe ? 2 : 1); const j = lireIdent(s, j0); const nom = s.slice(j0, j).toLowerCase(); let args = null, fin = j; if (s[j] === '(') { fin = lireParens(s, j); args = s.slice(j + 1, fin - 1); } cur.parts.push({ t: pe || /^(before|after|first-letter|first-line|placeholder|selection|marker|backdrop)$/.test(nom) ? 'pe' : 'pc', v: s.slice(i, fin), nom, args }); i = fin; continue; }
    if (/[A-Za-z_-]/.test(c) || c.charCodeAt(0) > 127) { const j = lireIdent(s, i); cur.parts.push({ t: 'tag', v: s.slice(i, j).toLowerCase() }); i = j; continue; }
    if (c === '&' || c === '|') throw new Error('imbrication');
    throw new Error('caractère ' + c);
  }
  return out;
}

function elargir(sel, imper) {
  const comps = decouper(sel);
  const res = [];
  for (let k = 0; k < comps.length; k++) {
    const { comb, parts } = comps[k];
    const racine = parts.some((p) => (p.t === 'tag' && (p.v === 'html' || p.v === 'body')) || (p.t === 'pc' && p.nom === 'root'));
    if (racine) { continue; }
    // « A + B » / « A ~ B » : A n'est plus exigé.
    if (comb === '+' || comb === '~') { if (res.length) res.pop(); }
    let tag = null, id = null; const classes = [], attrs = [], iss = [];
    for (const p of parts) {
      if (p.t === 'tag') tag = p.v; else if (p.t === 'id') id = p.v; else if (p.t === 'class') { if (!imper.has(p.nom)) classes.push(p); }
      else if (p.t === 'attr') attrs.push(p);
      else if (p.t === 'pc' && (p.nom === 'is' || p.nom === 'where' || p.nom === 'matches' || p.nom === '-webkit-any') && p.args != null) {
        const a = decouperListe(p.args).map((x) => elargir(x, imper));
        if (!a.includes('*') && a.length) iss.push(':is(' + a.join(', ') + ')');
      }
    }
    const cl = classes.find((c) => !ETAT.test(c.nom)) || classes[0];
    // une classe au préfixe construit : n'importe quelle classe de ce préfixe (le plus long qui convient)
    let clv = cl ? cl.v : '';
    if (cl) { let best = ''; for (const x of imper) if (x[0] === '^' && cl.nom.startsWith(x.slice(1)) && x.length - 1 > best.length) best = x.slice(1); if (best) clv = `[class*="${best}"]`; }
    let comp = (tag || '') + (id || '') + clv;
    // un attribut seul : sa PRÉSENCE, sauf s'il est posé par du code (état) ou un drapeau de la racine (data-vrm-dN).
    const at = attrs.find((a) => !imper.has('@' + a.nom.toLowerCase()) && !/^data-vrm-d\d+$/i.test(a.nom));
    if (!comp && at) comp = '[' + at.nom + ']';
    comp += iss.join('');
    if (!comp) continue;
    res.push(comp);
  }
  return res.length ? res.join(' ') : '*';
}

// Les règles d'un fichier, avec leur id et leurs sélecteurs (élargis).
function reglesDe(fichier, imper) {
  const texte = fs.readFileSync(fichier, 'utf8');
  const racine = postcss.parse(texte, { from: fichier });
  const rel = path.relative(RACINE, fichier);
  const out = [];
  racine.walkRules((r) => {
    if (r.parent && r.parent.type === 'atrule' && /keyframes$/i.test(r.parent.name)) return;
    const sels = (r.selectors || []).map((s) => {
      let g; try { g = elargir(s, imper); } catch (_) { g = '*'; }
      return { orig: s, g };
    });
    out.push({ id: `${rel}:${r.source.start.line}:${r.source.start.column}`, f: rel, octets: r.toString().length, sels });
  });
  return { racine, regles: out };
}

module.exports = { RACINE, ETAT, marcher, classesImperatives, elargir, decouper, decouperListe, reglesDe };

if (require.main === module) {
  const imper = classesImperatives();
  for (const s of process.argv.slice(2)) console.log(JSON.stringify(s), '→', JSON.stringify(elargir(s, imper)));
}
