#!/usr/bin/env node
// recopier-moteur-bordereaux (29 déc. 2026) — LE TAMPON ET L'IMPRESSION DES BORDEREAUX DE L'EXTENSION SONT CEUX DE L'APP.
// Julien (29 déc.) : « Il faut que le tamponnage des bordereaux et l'impression des bordereaux soient exactement pareils
// dans l'extension que dans l'application. […] Bien sûr, il faut respecter les abonnements. »
// Une règle, un propriétaire (CLAUDE.md §5) : le moteur est le code de l'APP, jamais réécrit. Ce script :
//   1. lit le texte de l'app (`sourceApp` : App.jsx et ses écrans recollés), y prend `composerBordereaux` (« Imprimer N
//      bordereaux » : un PDF, l'ordre, le nom du fichier) et `choisirTampon`, puis TOUT ce qu'ils appellent, déclaration par
//      déclaration, TELLES QUELLES (fermeture calculée par l'analyse du code, pas une liste à tenir) ;
//   2. empaquette (esbuild) ces déclarations avec les modules qu'elles importent (src/impression/*, src/abonnement/
//      numerosOffre.js, planVentes.js, plan-regle.js, src/etiquetage/*…), eux aussi tels quels ;
//   3. remplace SEULEMENT ce que l'app lit dans sa mémoire et son message, par l'adaptateur de l'extension
//      (scripts/moteur-bordereaux/ : `load` = la ligne `main` du compte, `abonnementPublie` = la réponse brute du serveur,
//      pdf.js embarqué au lieu du script distant, `tr` = les mots de l'app dans les 5 langues) — aucune règle n'y vit ;
//   4. écrit vinted-sync-extension/vrm-bordereaux-app.js (`globalThis.__vrmBordereauxApp`).
// `--verifie` : rouge si la copie n'est plus celle de l'app (on ne la corrige JAMAIS à la main : on relance ce script).
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const NM = path.join(R, 'node_modules');
const esbuild = require(path.join(NM, 'esbuild'));
const parser = require(path.join(NM, '@babel/parser'));
const traverse = require(path.join(NM, '@babel/traverse')).default;
const { sourceAppCode } = require('./_source-app.cjs');   // le texte TEL QU'ÉCRIT (`tr('k')` gardés), pas sa version en français des audits
const _iS = process.argv.indexOf('--sortie');   // `--sortie <fichier>` : écrire ailleurs (le banc fabrique la référence de l'app sans toucher à l'extension)
const SORTIE = _iS > 0 ? path.resolve(process.argv[_iS + 1]) : path.join(R, 'vinted-sync-extension', 'vrm-bordereaux-app.js');
const SHIM = path.join(__dirname, 'moteur-bordereaux');
const RACINES = ['composerBordereaux', 'choisirTampon', 'reglageTamponsChoisi'];
// Ce que l'app lit dans SA mémoire ou montre à SON écran : pris dans l'adaptateur (scripts/moteur-bordereaux/app.js).
const FRONTIERE = ['load', 'save', 'toast', 'chargerPdfjs', 'libererOngletPdf', 'demanderPlacementTampon', 'memoriserPositionTampon'];
const PARSE = { sourceType: 'module', plugins: ['jsx'] };

function construireModule() {
  const src = sourceAppCode(R);
  const ast = parser.parse(src, PARSE);
  const decl = new Map();
  for (const st of ast.program.body) {
    const s = st.type === 'ExportNamedDeclaration' && st.declaration ? st.declaration : st;
    if (s.type === 'VariableDeclaration') for (const d of s.declarations) traverse.cheap(d.id, (n) => { if (n.type === 'Identifier' && !decl.has(n.name)) decl.set(n.name, s); });
    else if ((s.type === 'FunctionDeclaration' || s.type === 'ClassDeclaration') && s.id) decl.set(s.id.name, s);
  }
  // Les imports de l'app ET de chaque écran découpé (le texte recollé les dédoublonne) : nom local → module, nom importé.
  const imports = new Map();
  const fichiers = [path.join(R, 'src', 'App.jsx'), ...fs.readdirSync(path.join(R, 'src', 'ecrans')).filter((f) => /\.jsx?$/.test(f)).sort().map((f) => path.join(R, 'src', 'ecrans', f))];
  for (const f of fichiers) {
    const t = fs.readFileSync(f, 'utf8');
    const a = parser.parse(t, PARSE);
    for (const st of a.program.body) {
      if (st.type !== 'ImportDeclaration') continue;
      const v = st.source.value;
      if (!/^\./.test(v) || /(^|\/)App\.jsx$/.test(v) || /\.(css|svg|png)$/.test(v)) continue;
      if (/^\.\/[^/]+\.jsx?$/.test(v) && path.dirname(f).endsWith('ecrans')) continue;   // un autre écran : recollé dans le texte
      const abs = path.resolve(path.dirname(f), v);
      for (const sp of st.specifiers) {
        if (imports.has(sp.local.name)) continue;
        const imp = sp.type === 'ImportDefaultSpecifier' ? 'default' : sp.type === 'ImportNamespaceSpecifier' ? '*' : (sp.imported.name || sp.imported.value);
        imports.set(sp.local.name, { abs, imp });
      }
    }
  }
  const pris = new Set(), externes = new Map(), frontiere = new Set(), inconnus = new Set();
  const file = [...RACINES];
  while (file.length) {
    const n = file.pop();
    if (pris.has(n) || externes.has(n) || frontiere.has(n)) continue;
    if (FRONTIERE.includes(n)) { frontiere.add(n); continue; }
    const st = decl.get(n);
    if (!st) { if (imports.has(n)) externes.set(n, imports.get(n)); else inconnus.add(n); continue; }
    pris.add(n);
    const morceau = parser.parse(src.slice(st.start, st.end), PARSE);
    traverse(morceau, { ReferencedIdentifier(p) { const nm = p.node.name, b = p.scope.getBinding(nm); if ((!b || b.scope.block.type === 'Program') && nm !== n) file.push(nm); } });
  }
  // Les noms globaux du navigateur restent ceux du navigateur ; tout autre nom inconnu est une erreur (jamais un trou silencieux).
  const GLOBAUX = new Set(['Math', 'Boolean', 'String', 'Array', 'Set', 'Map', 'Object', 'Number', 'Error', 'Promise', 'Date', 'JSON', 'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'NaN', 'Infinity', 'undefined', 'Uint8Array', 'Uint16Array', 'Uint32Array', 'Uint8ClampedArray', 'Float32Array', 'ArrayBuffer', 'TextDecoder', 'TextEncoder', 'ImageData', 'document', 'window', 'globalThis', 'console', 'setTimeout', 'clearTimeout', 'fetch', 'AbortController', 'Blob', 'URL', 'atob', 'btoa', 'navigator', 'RegExp', 'Symbol', 'Image', 'createImageBitmap', 'encodeURIComponent', 'decodeURIComponent']);
  const vraisInconnus = [...inconnus].filter((x) => !GLOBAUX.has(x));
  if (vraisInconnus.length) throw new Error('noms introuvables dans l’app : ' + vraisInconnus.join(', '));
  // Une lecture DIRECTE de la mémoire de l'app (localStorage, sessionStorage) dans le moteur : interdite (la page vinted.fr partage
  // ce stockage) — elle doit passer par `load`, que l'adaptateur sert.
  const corps = [...pris].map((n) => decl.get(n)).filter((s, i, a) => a.indexOf(s) === i).sort((a, b) => a.start - b.start).map((s) => src.slice(s.start, s.end));
  const interdit = corps.find((c) => /\b(localStorage|sessionStorage|indexedDB)\b/.test(c));
  if (interdit) throw new Error('le moteur lit la mémoire de l’app sans `load` : ' + interdit.slice(0, 120));
  const parModule = new Map();
  for (const [loc, { abs, imp }] of externes) { if (!parModule.has(abs)) parModule.set(abs, []); parModule.get(abs).push([imp, loc]); }
  const lignesImport = [`import { ${[...frontiere].sort().join(', ')} } from ${JSON.stringify(path.join(SHIM, 'app.js'))};`];
  for (const [abs, l] of [...parModule].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const def = l.filter(([i]) => i === 'default').map(([, loc]) => loc), ns = l.filter(([i]) => i === '*').map(([, loc]) => loc), nom = l.filter(([i]) => i !== 'default' && i !== '*').sort((a, b) => (a[1] < b[1] ? -1 : 1));
    for (const d of def) lignesImport.push(`import ${d} from ${JSON.stringify(abs)};`);
    for (const d of ns) lignesImport.push(`import * as ${d} from ${JSON.stringify(abs)};`);
    if (nom.length) lignesImport.push(`import { ${nom.map(([i, loc]) => (i === loc ? i : `${i} as ${loc}`)).join(', ')} } from ${JSON.stringify(abs)};`);
  }
  const texte = [...lignesImport, ...corps, `export { ${RACINES.join(', ')} };`].join('\n');
  return { texte, n: pris.size };
}

// Les mots de l'app dont le moteur a besoin, dans les 5 langues (les clés écrites en toutes lettres dans le code empaqueté).
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const lireDico = (f) => { const s = fs.readFileSync(f, 'utf8').replace(/^\s*export default\s*/m, 'module.exports = '); const m = { exports: {} }; try { new Function('module', s)(m); } catch (_) { return {}; } return m.exports && typeof m.exports === 'object' ? m.exports : {}; };
function dicos(cles) {
  const out = {};
  for (const lg of LANGUES) {
    const d = path.join(R, 'src', 'i18n', 'langues', lg), tout = {};
    for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.js')).sort()) Object.assign(tout, lireDico(path.join(d, f)));
    if (lg === 'fr') { try { Object.assign(tout, lireDico(path.join(R, 'src', 'i18n', 'langues', 'fr-accueil.js'))); } catch (_) {} }
    out[lg] = {};
    for (const k of cles) { if (lg === 'fr' && typeof tout[k] !== 'string' && typeof tout[k + '.art'] !== 'string') continue; if (typeof tout[k] === 'string') out[lg][k] = tout[k]; if (typeof tout[k + '.art'] === 'string') out[lg][k + '.art'] = tout[k + '.art']; }
  }
  return out;
}
function shimI18n(table) {
  return `// Les mots de l'app (src/i18n/langues/*), RECOPIÉS par scripts/recopier-moteur-bordereaux.cjs — la langue est celle de l'extension.
const MOTS = ${JSON.stringify(table)};
let langue = 'fr';
export const poserLangue = (l) => { langue = MOTS[l] ? l : 'fr'; };
export const LANGUES = ${JSON.stringify(LANGUES)};
export const langueCourante = () => langue;
const LOCALES = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' };
export const localeCourante = () => LOCALES[langue] || 'fr-FR';
export const nombre = (n, opts) => (n == null || Number.isNaN(Number(n)) ? '—' : Number(n).toLocaleString(localeCourante(), opts));
const remplir = (s, vars) => (vars ? String(s).replace(/\\{(\\w+)\\}/g, (m, k) => { if (!(k in vars)) return m; const v = vars[k]; return typeof v === 'number' ? nombre(v) : String(v == null ? '' : v); }) : String(s));
const brut = (k) => { const d = MOTS[langue] || MOTS.fr; return d[k + '.art'] != null ? d[k + '.art'] : d[k] != null ? d[k] : MOTS.fr[k + '.art'] != null ? MOTS.fr[k + '.art'] : MOTS.fr[k]; };
export const tr = (k, vars) => { const v = brut(k); return v == null ? String(k) : remplir(v, vars); };
export const t = tr;
export const trOu = (k, repli, vars) => { const v = brut(k); return v == null ? remplir(repli, vars) : remplir(v, vars); };
export const connu = (k) => brut(k) != null;
`;
}

async function empaqueter() {
  const { texte, n } = construireModule();
  const i18nChemin = path.join(R, 'src', 'i18n', 'index.js');
  const alias = (table) => ({
    name: 'adaptateur-extension',
    setup(b) {
      b.onResolve({ filter: /\?vrai$/ }, (a) => ({ path: path.resolve(a.resolveDir, a.path.replace(/\?vrai$/, '')) }));
      b.onResolve({ filter: /.*/ }, (a) => {
        if (a.path === 'pdf-lib') return { path: path.join(SHIM, 'pdf-lib.cjs') };
        if (a.kind === 'entry-point' || !/^\.|^\//.test(a.path)) return undefined;
        const p = path.resolve(a.resolveDir, a.path);
        if (/[\\/]src[\\/]App\.jsx$/.test(p)) return { path: path.join(SHIM, 'app.js') };
        if (p === i18nChemin) return { path: 'i18n', namespace: 'mots' };
        if (/[\\/]src[\\/]memoireLocale\.js$/.test(p)) return { path: path.join(SHIM, 'memoire.js') };
        if (/[\\/]src[\\/]abonnement[\\/]etatAbonnement\.js$/.test(p) && !a.importer.startsWith(SHIM)) return { path: path.join(SHIM, 'abonnement.js') };
        return undefined;
      });
      b.onLoad({ filter: /.*/, namespace: 'mots' }, () => ({ contents: shimI18n(table), loader: 'js' }));
    },
  });
  const entree = `${texte}
export { poserContexte, ditsDuContexte } from ${JSON.stringify(path.join(SHIM, 'app.js'))};
export { poserAbonnement, lectureSeuleActive, etatAbonnement } from ${JSON.stringify(path.join(SHIM, 'abonnement.js'))};
export { poserLangue } from 'i18n-adaptateur';
import { poserContexte as __ctx, ditsDuContexte as __dits } from ${JSON.stringify(path.join(SHIM, 'app.js'))};
import { poserAbonnement as __abo, lectureSeuleActive as __ls } from ${JSON.stringify(path.join(SHIM, 'abonnement.js'))};
import { poserLangue as __lg } from 'i18n-adaptateur';
import { skuVeutDescription as __sku } from ${JSON.stringify(path.join(R, 'src', 'impression', 'tampons.js'))};
import { numeroVendeurDe as __nv } from ${JSON.stringify(path.join(R, 'src', 'etiquetage', 'numeroVendeurApp.js'))};
import { noterLectureNumero as __noter, oublierLecturesNumero as __oublier } from ${JSON.stringify(path.join(R, 'src', 'abonnement', 'numerosOffre.js'))};
${fs.readFileSync(path.join(SHIM, 'imprimer.js'), 'utf8')}
`;
  const opts = (table) => ({
    stdin: { contents: entree, resolveDir: path.join(R, 'src'), sourcefile: 'moteur-bordereaux-app.js', loader: 'jsx' },
    bundle: true, write: false, format: 'iife', globalName: '__vrmBordereauxAppLib', platform: 'browser', target: 'es2020',
    charset: 'utf8', legalComments: 'none', metafile: true, logLevel: 'silent', treeShaking: true,
    plugins: [{ name: 'mots-adaptateur', setup(b) { b.onResolve({ filter: /^i18n-adaptateur$/ }, () => ({ path: 'i18n', namespace: 'mots' })); } }, alias(table)],
  });
  // 1er passage : les clés de mots que le code empaqueté écrit en toutes lettres ; 2e : avec leur table.
  const r1 = await esbuild.build(opts({}));
  const code1 = r1.outputFiles[0].text;
  const cles = new Set();
  // Toute chaîne du code empaqueté qui EST une clé de l'app (tr('impr.x'), T('impr.retour.pdfHaut', …) passé à un module…).
  for (const m of code1.matchAll(/(["'])([a-z][\w]*(?:\.[\w-]+)+)\1/g)) cles.add(m[2]);
  const dyn = [...code1.matchAll(/\b(?:tr|trOu)\(\s*`([^`]*)`/g)].map((m) => m[1]);
  for (const d of dyn) { const pre = d.split('${')[0]; if (pre) cles.add('__prefixe__' + pre); }
  const prefixes = [...cles].filter((k) => k.startsWith('__prefixe__')).map((k) => k.slice(11));
  const toutes = new Set([...cles].filter((k) => !k.startsWith('__prefixe__')));
  if (prefixes.length) {
    for (const lg of ['fr']) {
      const d = path.join(R, 'src', 'i18n', 'langues', lg);
      for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.js'))) for (const k of Object.keys(lireDico(path.join(d, f)))) if (prefixes.some((p) => k.startsWith(p))) toutes.add(k.replace(/\.art$/, ''));
    }
  }
  const table = dicos([...toutes].sort());
  const r2 = await esbuild.build(opts(table));
  const corps = r2.outputFiles[0].text;
  const entrees = Object.keys(r2.metafile.inputs).sort();
  const tete = `// ════════════════════════════════════════════════════════════════════════════
//  LE MOTEUR DES BORDEREAUX DE L'APP, RECOPIÉ — ⚠️ NE PAS MODIFIER À LA MAIN.
//  Fabriqué par scripts/recopier-moteur-bordereaux.cjs depuis le code de l'app (${n} déclarations d'App.jsx et de ses
//  écrans : composerBordereaux, poserBordereau, tamponnerBordereau, choisirTampon…, et les modules qu'elles importent).
//  Julien (29 déc.) : « le tamponnage des bordereaux et l'impression des bordereaux exactement pareils dans l'extension
//  que dans l'application ». Le fond de l'extension pose les réglages lus (poserContexte), la réponse brute de l'abonnement
//  (poserAbonnement) et la langue (poserLangue), puis appelle composerBordereaux comme l'app. Pour changer une règle :
//  la changer dans l'app, puis relancer le script (\`--verifie\` rougit sinon).
//  Modules empaquetés : ${entrees.length} (dont ${entrees.filter((e) => e.startsWith('scripts/')).length} adaptateurs de l'extension).
// ════════════════════════════════════════════════════════════════════════════
`;
  const pied = `\n;(() => { try { if (typeof __vrmBordereauxAppLib === 'object' && __vrmBordereauxAppLib) { globalThis.__vrmBordereauxApp = __vrmBordereauxAppLib; globalThis.__vrmBordereauxAppV = 1; } } catch (_) {} })();\n`;
  return { texte: tete + corps + pied, entrees, n };
}

(async () => {
  let r;
  try { r = await empaqueter(); } catch (e) { console.log('❌ moteur des bordereaux pas empaqueté : ' + String((e && e.message) || e).slice(0, 2000)); process.exit(1); }
  if (process.argv.includes('--liste')) console.log(r.entrees.join('\n'));
  if (process.argv.includes('--verifie')) {
    const avant = fs.existsSync(SORTIE) ? fs.readFileSync(SORTIE, 'utf8') : '';
    if (avant !== r.texte) { console.log('❌ le moteur des bordereaux de l’extension n’est plus celui de l’app : node scripts/recopier-moteur-bordereaux.cjs'); process.exit(1); }
    console.log(`✅ moteur des bordereaux de l’app recopié à l’identique (${r.n} déclarations, ${r.entrees.length} modules)`); process.exit(0);
  }
  fs.writeFileSync(SORTIE, r.texte);
  console.log(`✅ moteur des bordereaux recopié : ${path.relative(R, SORTIE)} (${r.n} déclarations, ${r.entrees.length} modules, ${Math.round(r.texte.length / 1024)} Ko)`);
})();
