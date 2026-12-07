// ════════════════════════════════════════════════════════════════════════════
//  (28 nov., boutons-donnees-2) Lecture du CODE : les anciennes fenêtres modales faites main et leurs croix.
//  · `voiles(src)` : chaque `<div>` voile (position fixed, inset 0, fond rgba(0,0,0,…), onClick) qui n'est PAS une boîte de
//    dialogue accessible (ni role, ni <ModaleAccessible>) ⇒ [{ f, ligne }].
//  · `croix(src)` : chaque bouton dont le seul texte est « × » / « ✕ » sans `aria-label` ⇒ [{ f, ligne }].
//  Analyse par l'arbre (@babel/parser) : une découpe par expressions régulières se trompait sur les styles multi-lignes.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const racineDepot = path.join(__dirname, '..', '..');
const req = (m) => { try { return require(m); } catch (_) { return require(path.join(racineDepot, 'node_modules', m)); } };
const parser = req('@babel/parser');
const traverse = req('@babel/traverse').default;
function fichiers(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...fichiers(p)); else if (/\.jsx$/.test(e.name)) out.push(p);
  }
  return out;
}
function analyser(src) {
  const voiles = [], croix = [];
  for (const f of fichiers(src)) {
    const code = fs.readFileSync(f, 'utf8');
    if (!/×|✕|inset/.test(code)) continue;
    let ast; try { ast = parser.parse(code, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true }); } catch (_) { continue; }
    const rel = path.relative(src, f);
    traverse(ast, {
      JSXElement(p) {
        const o = p.node.openingElement; if (o.name.type !== 'JSXIdentifier') return;
        const attr = (n) => o.attributes.find((a) => a.type === 'JSXAttribute' && a.name.name === n);
        const ligne = code.slice(0, o.start).split('\n').length;
        if (o.name.name === 'div') {
          const st = attr('style'), oc = attr('onClick');
          if (st && oc && st.value && st.value.type === 'JSXExpressionContainer') {
            const s = code.slice(st.value.start, st.value.end);
            if (/position:\s*['"]fixed['"]/.test(s) && /inset:\s*0/.test(s) && /background:\s*['"]rgba\(\s*0,\s*0,\s*0/.test(s) && !attr('role')) voiles.push({ f: rel, ligne });
          }
        }
        if (o.name.name === 'button' || o.name.name === 'Btn' || o.name.name === 'Bouton' || o.name.name === 'BoutonBase') {
          const txt = p.node.children.map((c) => (c.type === 'JSXText' ? c.value : c.type === 'JSXExpressionContainer' && c.expression.type === 'StringLiteral' ? c.expression.value : '')).join('').trim();
          if ((txt === '×' || txt === '✕') && !attr('aria-label') && !attr('title')) croix.push({ f: rel, ligne });
        }
      },
    });
  }
  return { voiles, croix };
}
module.exports = { analyser };
if (require.main === module) { const r = analyser(process.argv[2] || path.join(racineDepot, 'src')); console.log(JSON.stringify(r, null, 1)); }
