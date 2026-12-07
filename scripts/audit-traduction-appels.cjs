#!/usr/bin/env node
// audit-traduction-appels — (7 déc., lot « traductions ») ce que l'écran AFFICHE d'une clé, pas seulement la clé.
//  A. Chaque `tr('clé', { … })` (objet littéral, sans `...`) passe TOUTES les variables `{x}` que la clé attend
//     (sinon `remplir()` laisse « {depuis} », « {faits} », « {champ} » à l'écran). Une clé à préfixe
//     (`tr('agent.refus.' + code, …)`) doit servir les variables de TOUTES les clés du préfixe.
//  B. Un pluriel ne reçoit jamais `n: nombre(…)` : une chaîne formatée (« 1 250 ») se lit 0 ⇒ « one » en français ;
//     `remplir()` formate déjà un `n` numérique.
//  C. Une espace en tête ou en fin d'un pluriel français (il se colle à ce qui précède) se retrouve dans CHAQUE forme
//     des autres langues (sinon « 12 reviews· 3 negative »).
//  D. Le mot « encaissé » ne s'affiche jamais (CLAUDE.md §5, src/libelles.js `ecartes`) — dictionnaire français.
// Lancer : node scripts/audit-traduction-appels.cjs  (code 1 si un contrôle échoue)
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
let parser; try { parser = require(path.join(__dirname, '..', 'node_modules', '@babel', 'parser')); } catch (_) { parser = require('@babel/parser'); }
const R = path.join(__dirname, '..');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
let ko = 0;
const dit = (ok, quoi, detail) => { if (!ok) ko++; console.log(`${ok ? '✓' : '✗'} ${quoi}${!ok && detail ? '\n    ' + JSON.stringify(detail).slice(0, 3000) : ''}`); };
const formes = (v) => (v && typeof v === 'object' ? Object.values(v) : [v]);
const vars = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
// Un suffixe calculé se résout quand il n'est fait que de textes (« a ? 'x' : 'y' ») ; sinon la clé n'est pas sue et
// A ne juge que les familles où le code peut être N'IMPORTE quelle clé du préfixe (le code de refus de l'agent).
const FAMILLES_COMPLETES = ['agent.refus.'];
// Une accolade VOULUE à l'écran : « {lien} est obligatoire » nomme la variable du modèle de message (facture Pro).
const ACCOLADES_VOULUES = { 'fa.msg.variables': ['lien'] };
const litteraux = (n) => (n.type === 'StringLiteral' ? [n.value] : n.type === 'ConditionalExpression' ? ((a, b) => (a && b ? [...a, ...b] : null))(litteraux(n.consequent), litteraux(n.alternate)) : null);
const nomCle = (p) => (p.key.type === 'Identifier' ? p.key.name : String(p.key.value));

(async () => {
  const D = {};
  for (const l of LANGUES) {
    const imp = async (n) => (await import(pathToFileURL(path.join(R, 'src', 'i18n', 'langues', n)).href)).default;
    D[l] = { ...(await imp(`${l}-accueil.js`)), ...(await imp(`${l}.js`)) };
  }
  const fr = D.fr;
  const cles = Object.keys(fr);
  dit(cles.length > 1000, `les dictionnaires se chargent (${cles.length} clés en français)`);

  // ── A et B : les appels de tr() dans src/
  const fichiers = [];
  (function w(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (f.name !== 'langues') w(p); } else if (/\.(jsx?|mjs)$/.test(f.name)) fichiers.push(p); } })(path.join(R, 'src'));
  const manques = [], formates = [];
  let nAppels = 0;
  for (const f of fichiers) {
    const src = fs.readFileSync(f, 'utf8');
    if (!/\btr\(/.test(src)) continue;
    let ast; try { ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true }); } catch (_) { continue; }
    const rel = path.relative(R, f);
    (function visite(n) {
      if (!n || typeof n.type !== 'string') return;
      if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'tr' && n.arguments.length >= 2 && n.arguments[1].type === 'ObjectExpression') {
        const [a0, a1] = n.arguments;
        // visees : les clés que l'appel peut afficher (A les juge toutes) ; famille : toutes celles du préfixe (B seulement).
        let visees = null, famille = null;
        if (a0.type === 'StringLiteral') visees = famille = a0.value in fr ? [a0.value] : null;
        else if (a0.type === 'BinaryExpression' && a0.operator === '+' && a0.left.type === 'StringLiteral' && /\.$/.test(a0.left.value)) {
          const pre = a0.left.value;
          famille = cles.filter((k) => k.startsWith(pre) && !k.slice(pre.length).includes('.'));
          const suites = litteraux(a0.right);
          visees = suites ? suites.map((x) => pre + x).filter((k) => k in fr) : FAMILLES_COMPLETES.includes(pre) ? famille : [];
        }
        if (famille && famille.length && !a1.properties.some((p) => p.type !== 'ObjectProperty' || p.computed)) {
          nAppels++;
          const donnees = new Set(a1.properties.map(nomCle));
          const ou = `${rel}:${n.loc.start.line}`;
          for (const k of visees) {
            const m = [...new Set(formes(fr[k]).flatMap(vars))].filter((v) => !donnees.has(v) && !(ACCOLADES_VOULUES[k] || []).includes(v));
            if (m.length) manques.push(`${ou} ${k} sans {${m.join('},{')}}`);
          }
          for (const k of famille) {
            if (fr[k] && typeof fr[k] === 'object') {
              const pn = a1.properties.find((p) => nomCle(p) === 'n');
              if (pn && pn.value.type === 'CallExpression' && pn.value.callee.type === 'Identifier' && pn.value.callee.name === 'nombre') formates.push(`${ou} ${k}`);
            }
          }
        }
      }
      for (const c of Object.keys(n)) {
        if (c === 'loc' || c === 'leadingComments' || c === 'trailingComments') continue;
        const v = n[c];
        if (Array.isArray(v)) v.forEach(visite); else if (v && typeof v.type === 'string') visite(v);
      }
    })(ast.program);
  }
  dit(nAppels > 500, `appels tr('clé', { … }) lus : ${nAppels}`);
  dit(!manques.length, `A chaque variable {x} de la clé est passée par l'appel (${new Set(manques).size} manque(s))`, [...new Set(manques)]);
  dit(!formates.length, `B un pluriel reçoit le nombre BRUT, jamais n: nombre(…) (${new Set(formates).size})`, [...new Set(formates)]);

  // ── C : espaces de bord, forme par forme
  const bord = (s) => [/^\s/.test(s), /\s$/.test(s)];
  for (const l of LANGUES.slice(1)) {
    const d = D[l];
    const fautes = cles.filter((k) => k in d && typeof fr[k] === 'object').filter((k) => {
      const f0 = formes(fr[k]).map((x) => bord(String(x)));
      if (!f0.every((b) => b[0] === f0[0][0] && b[1] === f0[0][1])) return false;   // le français lui-même hésite : on ne juge pas
      return formes(d[k]).some((x) => { const b = bord(String(x)); return (f0[0][0] && !b[0]) || (f0[0][1] && !b[1]); });
    });
    dit(!fautes.length, `C ${l} : un pluriel garde l'espace de tête/fin du français dans chaque forme (${fautes.length})`, fautes);
  }

  // ── D : « encaissé » à l'écran
  const encaisse = cles.filter((k) => formes(fr[k]).some((x) => /encaiss(é|ée|és|ées)(?![\p{L}])/iu.test(String(x))));
  dit(!encaisse.length, 'D aucun texte français ne dit « encaissé(e) » (CLAUDE.md §5)', encaisse);

  console.log(ko ? `\n${ko} contrôle(s) en échec` : '\ntout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
