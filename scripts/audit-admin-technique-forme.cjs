#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'ADMINISTRATION TECHNIQUE NE PLANTE JAMAIS SUR UNE RÉPONSE VIDE (22 déc.)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
//  `/api/compte?mode=pilotage&quoi=technique` qui répond `{"ok":true}` (vide, tronquée, autre version) faisait
//  planter tout l'écran Paramètres (`d.limites.length`, « Cet écran a un souci »). Règle : une réponse qui n'a
//  pas la forme de la route devient « — » avec la raison `forme`, jamais rendue.
//    F1  `formeTechnique` refuse null, `{ok:true}`, `{ok:false}`, `limites` qui n'est pas une liste ;
//    F2  elle accepte une vraie réponse (`ok` + `limites` en liste) ;
//    F3  le chargement passe par elle et range `forme` quand la réponse est « ok » mais mal formée ;
//    F4  `forme` est une raison connue (sinon « — » dirait la raison générique) et traduite en fr/en/es/it/de.
//  `--prouve` : chaque mutation doit rougir.   Lancer : node scripts/audit-admin-technique-forme.cjs [--prouve]
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const FICHIER = path.join(R, 'src/composants/AdminTechnique.jsx');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

function controler(src, langues, dire) {
  let ok = true;
  const dit = (c, m, d) => { if (!c) ok = false; dire(c, m, d); };
  const m = src.match(/export const formeTechnique = (\([^)]*\) => [^;\n]+);/);
  let f = null;
  try { f = m ? (0, eval)(m[1]) : null; } catch (_) { f = null; }
  dit(typeof f === 'function', 'F0 `formeTechnique` existe');
  const essai = (x) => { try { return f ? f(x) : undefined; } catch (_) { return 'plante'; } };
  dit([null, undefined, {}, { ok: true }, { ok: false, limites: [] }, { ok: true, limites: {} }, { ok: true, limites: null }].every((x) => essai(x) === false), 'F1 réponse vide ou mal formée ⇒ refusée (jamais rendue)');
  dit(essai({ ok: true, limites: [] }) === true && essai({ ok: true, limites: [{ cle: 'x' }], base: null }) === true, 'F2 une vraie réponse est acceptée');
  const charge = (src.match(/setD\(r\.ok[^\n]*\);/) || [''])[0];
  dit(/formeTechnique\(j\)/.test(charge) && /'forme'/.test(charge), 'F3 le chargement passe par `formeTechnique` et range la raison `forme`', charge.slice(0, 160));
  const raisons = (src.match(/const RAISONS = \[([^\]]*)\]/) || ['', ''])[1];
  dit(/'forme'/.test(raisons), 'F4 `forme` est une raison connue');
  dit(langues.every((t) => /"tec\.raison\.forme":\s*"[^"]{3,}"/.test(t)), 'F5 la raison est traduite dans les 5 langues');
  return ok;
}

const lire = () => ({ src: fs.readFileSync(FICHIER, 'utf8'), langues: LANGUES.map((l) => fs.readFileSync(path.join(R, `src/i18n/langues/${l}/adminTechnique.js`), 'utf8')) });
let rouges = 0, verts = 0;
const { src, langues } = lire();
controler(src, langues, (c, m, d) => { if (c) verts++; else rouges++; console.log(`${c ? '  ✅' : '  ❌'} ${m}${!c && d ? ' — ' + d : ''}`); });

if (process.argv.includes('--prouve')) {
  console.log('\n— mutations —');
  const MUT = {
    'forme ancienne (j.ok suffit)': ['src', 'export const formeTechnique = (j) => !!(j && j.ok && Array.isArray(j.limites));', 'export const formeTechnique = (j) => !!(j && j.ok);'],
    'chargement sans la garde': ['src', "setD(r.ok && formeTechnique(j) ? j :", "setD(r.ok && j && j.ok ? j :"],
    'raison générique au lieu de forme': ['src', "erreur: r.ok && j && j.ok ? 'forme' :", 'erreur:'],
    'forme absente des raisons': ['src', "const RAISONS = ['forme', ", 'const RAISONS = ['],
    'traduction manquante': ['lang', '"tec.raison.forme"', '"tec.raison.formeX"'],
  };
  let prises = 0;
  for (const [nom, [ou, de, vers]] of Object.entries(MUT)) {
    const s2 = ou === 'src' ? src : src;
    const l2 = ou === 'lang' ? langues.map((t, i) => (i === 2 ? t.replace(de, vers) : t)) : langues;
    const present = ou === 'src' ? src.includes(de) : langues[2].includes(de);
    const ok = present && !controler(ou === 'src' ? s2.replace(de, vers) : s2, l2, () => {});
    if (ok) prises++; else rouges++;
    console.log(`${ok ? '  ✅' : '  ❌'} mutation « ${nom} » ${present ? (ok ? 'rougit' : 'reste VERTE') : ': motif introuvable'}`);
  }
  console.log(`  ${prises}/${Object.keys(MUT).length} mutations repérées`);
}
console.log(`\n${rouges ? '❌' : '✅'} ${verts} vert(s), ${rouges} rouge(s).`);
process.exit(rouges ? 1 : 0);
