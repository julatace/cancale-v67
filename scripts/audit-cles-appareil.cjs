#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  CE QUE L'APPAREIL GARDE D'UN COMPTE PART AU CHANGEMENT DE COMPTE (12 déc. 2026, lot isolation)
//  Le ménage `wipeLocalData` (src/App.jsx) efface les clés `vinted_`/`vrm_`/`cancale` et quelques bases IndexedDB ;
//  `reprise_masquee`, `reprise_appareil` (src/reprise.js) et les bases `vrm-studio`, `vrm_couleurs_photos` y échappaient.
//  Statique (le code lu, commentaires retirés), donc une clé ou une base AJOUTÉE demain est jugée sans toucher ce fichier :
//   K1 chaque clé du localStorage écrite par src/ (constante ou littéral) commence par `vinted_`/`vrm_`/`cancale`, ou est dans
//      CLES_COMPTE_HORS_PREFIXE (effacée) ou KEEP_ON_SWITCH (gardée exprès) ;
//   K2 chaque base IndexedDB ouverte par src/ est vidée par `wipeLocalData` (une fonction exportée de SON module y est appelée)
//      — sauf `vrm-session-onglets` (la session seule) et `vrm-gestes` (SES changements pas encore envoyés, sous SON uid) ;
//   K3 les clés de CLES_COMPTE_HORS_PREFIXE sont bien dans la boucle du ménage.
//  `--src <arbre>` : un autre arbre. `--prouve` : origin/main et 3 mutations doivent être ROUGES.
//  La preuve en vrai navigateur : scripts/bancs/cloisonnement-onglet.cjs (« appareil » : A puis B, ce qui reste).
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
const RACINE = arg('--src') ? path.resolve(arg('--src')) : path.join(__dirname, '..');

if (process.argv.includes('--prouve')) {
  const ici = path.join(__dirname, '..');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-cles-appareil-'));
  const arbre = (nom, ref) => { const d = path.join(tmp, nom); fs.mkdirSync(d); cp.execSync(`git -C "${ici}" archive ${ref} src | tar -x -C "${d}"`); return d; };
  const courant = () => { const d = path.join(tmp, 'c' + Math.random().toString(36).slice(2)); fs.mkdirSync(d); fs.cpSync(path.join(ici, 'src'), path.join(d, 'src'), { recursive: true }); return d; };
  const muter = (d, f, de, vers) => { const p = path.join(d, f); const t = fs.readFileSync(p, 'utf8'); const t2 = t.replace(de, vers); if (t2 === t) { console.log(`❌ mutation introuvable dans ${f}`); process.exit(1); } fs.writeFileSync(p, t2); return d; };
  const cas = [
    ['origin/main', arbre('main', 'origin/main')],
    ['reprise_masquee oubliée', muter(courant(), 'src/App.jsx', "const CLES_COMPTE_HORS_PREFIXE = ['reprise_appareil', 'reprise_masquee'];", "const CLES_COMPTE_HORS_PREFIXE = ['reprise_appareil'];")],
    ['studio pas vidé', muter(courant(), 'src/App.jsx', "m.effacerPrises()", 'void m')],
    ['nouvelle base jamais vidée', (() => { const d = courant(); fs.writeFileSync(path.join(d, 'src', 'trouBase.js'), "export const ouvrirTrou = () => indexedDB.open('vrm-trou', 1);\nexport const viderTrou = () => {};\n"); return d; })()],
  ];
  let bon = true;
  for (const [nom, d] of cas) { const r = cp.spawnSync(process.execPath, [__filename, '--src', d], { encoding: 'utf8' }); const ok = r.status !== 0; if (!ok) bon = false; console.log(`${ok ? '✅' : '❌'} sur ${nom} : ROUGE (${(r.stdout.match(/❌/g) || []).length} en échec)`); }
  const r = cp.spawnSync(process.execPath, [__filename], { encoding: 'utf8' });
  console.log(`${r.status === 0 ? '✅' : '❌'} sur ce code : VERT`);
  process.exit(bon && r.status === 0 ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d ? ' — ' + d : ''}`); };
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
const fichiers = [];
(function marche(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) marche(p); else if (/\.(js|jsx|mjs)$/.test(e.name)) fichiers.push(p); } })(path.join(RACINE, 'src'));
const src = new Map(fichiers.map((f) => [f, sansCommentaires(fs.readFileSync(f, 'utf8'))]));
const tout = [...src.values()].join('\n');
const app = src.get(path.join(RACINE, 'src', 'App.jsx')) || '';

const tableau = (nom) => { const m = new RegExp(`const ${nom} = \\[([^\\]]*)\\]`).exec(app); return m ? [...m[1].matchAll(/'([^']+)'|"([^"]+)"/g)].map((x) => x[1] || x[2]) : []; };
const GARDE = tableau('KEEP_ON_SWITCH').concat(['vrm_session']);
const HORS = tableau('CLES_COMPTE_HORS_PREFIXE');
const PREFIXE = /^(vinted_|vrm_|cancale)/;

// K1 — les clés : littéraux de setItem/getItem, et constantes passées à setItem/getItem.
// Une constante se lit dans SON fichier (une même lettre `k` veut dire autre chose ailleurs), sinon une constante EXPORTÉE
// d'un autre module ; une valeur construite (`'x' + id`, gabarit) n'est pas une clé fixe : ignorée.
const valeurConst = (t, n) => {
  const re = (x) => new RegExp(`(?:const|let|var)\\s+${n}\\s*=\\s*['"]([^'"]+)['"]\\s*[;,\\n]`).exec(x);
  const m = re(t) || new RegExp(`export\\s+const\\s+${n}\\s*=\\s*['"]([^'"]+)['"]\\s*[;,\\n]`).exec(tout);
  return m ? m[1] : null;
};
const cles = new Set();
for (const t of src.values()) {
  for (const [, , lit, ident] of t.matchAll(/(localStorage|\bls|\bLS|stockage)\.(?:setItem|getItem)\(\s*(?:['"`]([^'"`$]+)['"`]\s*[,)]|([A-Za-z_$][\w$]*)\s*[,)])/g)) {
    if (lit) cles.add(lit); else if (ident) { const v = valeurConst(t, ident); if (v) cles.add(v); }
  }
}
const sansRegle = [...cles].filter((k) => !PREFIXE.test(k) && !HORS.includes(k) && !GARDE.includes(k));
dit(cles.size > 20, `K1 les clés du localStorage relevées dans src/ (${cles.size})`, 'le relevé ne trouve presque rien : il ne mesure plus');
dit(!sansRegle.length, 'K1 chaque clé sans préfixe est effacée au changement de compte (CLES_COMPTE_HORS_PREFIXE) ou gardée exprès (KEEP_ON_SWITCH)', 'sans règle : ' + sansRegle.join(', '));

// K2 — les bases IndexedDB.
const debutWipe = app.indexOf('const wipeLocalData = ');
const corpsWipe = debutWipe >= 0 ? app.slice(debutWipe, app.indexOf('\n};', debutWipe)) : '';
dit(corpsWipe.length > 200, 'K2 le ménage `wipeLocalData` est trouvé dans App.jsx');
const EXEMPTES = {
  'vrm-session-onglets': 'la session seule, remplacée par celle du vendeur suivant',
  // Le registre des gestes faits HORS LIGNE (src/gestesHorsLigne.js) : un enregistrement PAR compte (clé = uid), jamais lu pour
  // un autre uid. Ce sont SES changements pas encore envoyés : l'effacer quand un autre se connecte les perdrait (ils partent
  // quand il revient). Cloisonné par la clé, pas par le ménage.
  'vrm-gestes': 'ses changements pas encore envoyés, rangés sous SON uid, jamais lus pour un autre',
};
const appels = new Set([...corpsWipe.matchAll(/\b([A-Za-z_$][\w$]*)\s*\(/g)].map((m) => m[1]));
let nBases = 0;
for (const [f, t] of src) {
  for (const m of t.matchAll(/\.open\(\s*(?:['"]([^'"]+)['"]|([A-Za-z_$][\w$]*))\s*,\s*\d/g)) {
    if (!/indexedDB|idb/.test(t.slice(Math.max(0, m.index - 30), m.index + 1))) continue;
    let nom = m[1] || (() => { const r = new RegExp(`(?:const|let|var)\\s+${m[2]}\\s*=\\s*['"]([^'"]+)['"]`).exec(t) || new RegExp(`\\b${m[2]}\\s*=\\s*['"]([^'"]+)['"]`).exec(t); return r ? r[1] : null; })();
    if (!nom) continue;
    nBases++;
    if (EXEMPTES[nom]) { dit(true, `K2 base « ${nom} » : exemptée (${EXEMPTES[nom]})`); continue; }
    const exports = [...t.matchAll(/export\s+(?:async\s+)?(?:function\s+|const\s+)([A-Za-z_$][\w$]*)/g)].map((x) => x[1]);
    // Appelée par son nom, dans le ménage (importée telle quelle ou par `m.nom()` après un import à la demande).
    const vide = exports.filter((e) => appels.has(e) || corpsWipe.includes('.' + e + '('));
    dit(vide.length > 0, `K2 base « ${nom} » (${path.relative(RACINE, f)}) : vidée au changement de compte`, `aucune de ses fonctions (${exports.slice(0, 8).join(', ')}) n'est appelée par wipeLocalData`);
  }
}
dit(nBases >= 6, `K2 les bases IndexedDB relevées dans src/ (${nBases})`, 'le relevé ne trouve presque rien : il ne mesure plus');

// K3 — les clés hors préfixe sont dans la boucle.
dit(HORS.length > 0 && /CLES_COMPTE_HORS_PREFIXE\.includes\(k\)/.test(corpsWipe), 'K3 CLES_COMPTE_HORS_PREFIXE est lue par la boucle du ménage');

console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
process.exit(ko ? 1 : 0);
