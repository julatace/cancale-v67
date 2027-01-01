#!/usr/bin/env node
// recopier-moteur-tampon-extension (30 déc. 2026, lot v18-tampon) — LE MOTEUR DU TAMPON DE L'APP, DANS L'EXTENSION, À L'OCTET PRÈS.
// Julien : « Dans l'extension, le tamponnage des bordereaux n'est pas du tout exactement pareil que sur l'application […] C'est une
// grave erreur […] il ne faut pas que ça se reproduise. »
// CAUSE : l'extension avait SON dessin (vrm-pdf.js `ecrireEnHaut` : la page réduite de 3 à 6 %, une bande blanche ajoutée en haut,
// le texte centré dedans) ; l'app pose le cartouche dans une zone BLANCHE trouvée sur le RENDU de la page (pdf.js), jamais rien
// réduit (Julien a refusé la bande le 28 oct.), N° à 12 mm en A4, la mention « Créé par vrm.center », l'étiquette 10×15 posée sur
// une A4, la thermique, la fiche colis quand rien n'est libre… Deux codes = deux tampons, tôt ou tard différents.
// REMÈDE : ce script EXTRAIT de l'app, TELLES QUELLES, les déclarations dont `poserBordereau` (src/ecrans/Impression.js) et le
// tampon d'un retour (`tamponnerBordereau`, `tamponPourPage`) ont besoin — App.jsx et Impression.js lus par @babel/parser, la
// fermeture des noms calculée (rien n'est réécrit, aucune ligne n'est choisie à la main) — et les empaquette (esbuild) avec les
// modules purs qu'elles importent (src/impression/*.js, numerosOffre, numeroVendeur…) dans vinted-sync-extension/vrm-tampon-app.js.
// Les SEULES choses données par l'extension (le module `vrm:ctx` ci-dessous, quelques lignes) sont ce que l'app lit de son
// navigateur : `load(clé)` ⇒ la valeur de la ligne `main` relue par le fond (les clés SYNCHRONISÉES de l'app, liste `CLES_LUES`),
// le plan et la réponse de l'offre (lus au serveur par le fond), la langue, pdf.js (3.11.174, la version de l'app, embarquée dans
// vinted-sync-extension/ (pdf.min.js, pdf.worker.min.js, pdfjs-LICENSE.txt : la boutique refuse les sous-dossiers) — aucun code distant).
// `--verifie` : rouge si la copie n'est plus celle de l'app (à relancer après toute modification du tampon dans l'app).
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = path.join(__dirname, '..');
const NM = fs.existsSync(path.join(R, 'node_modules')) ? path.join(R, 'node_modules') : path.join(process.cwd(), 'node_modules');
const parser = require(path.join(NM, '@babel/parser'));
const traverse = require(path.join(NM, '@babel/traverse')).default;
const esbuild = require(path.join(NM, 'esbuild'));
const SORTIE = path.join(R, 'vinted-sync-extension', 'vrm-tampon-app.js');
// `--vers=fichier` : le moteur seul, écrit là (un banc qui fabrique le tampon d'un AUTRE arbre — celui d'avant, §6.1) ; ni pdf.js ni background.js.
const VERS = (process.argv.find((a) => a.startsWith('--vers=')) || '').slice(7);
// Ce que l'extension appelle. Tout le reste en découle.
const RACINES = ['composerBordereaux', 'poserBordereau', 'tamponnerBordereau', 'tamponPourPage', 'posePrefsImpression', 'imprMode', 'imprimanteChoisie', 'extrasImpression', 'choisirTampon', 'bilanThermique'];
// Ce que l'app lit de SON navigateur (mémoire locale, état de session, écran) — donné par l'extension (`vrm:ctx`).
const DONNES = ['load', 'save', 'toast', 'tr', 'chargerPdfjs', 'reglePlanCourante', 'abonnementPublie', 'memoriserPositionTampon', 'demanderPlacementTampon', 'libererOngletPdf', '_placeurTampon'];
// Les modules que l'app importe et qui lisent son navigateur : remplacés par `vrm:ctx` (les noms qu'ils fournissent y sont).
const REDIRIGES = ['src/App.jsx', 'src/i18n/index.js', 'src/abonnement/etatAbonnement.js', 'src/abonnement/planVentes.js'].map((f) => path.join(R, f));
const PDFJS = { v: '3.11.174', dossier: '', fichiers: { 'pdf.min.js': 'e25064f02f87f5e65c27f1042e7ea82ad151cb755d843b30c25cf0c9f36cbb89', 'pdf.worker.min.js': '5687c11d7e54266b40cc3e52579526f7d788fcfaaa0641d8c157a10083b01c15' } };
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
// Ce que l'extension appelle aussi, pris dans un module pur de l'app (le N° du vendeur par l'identité de l'annonce, comme composerLot).
const AUSSI = [['./src/etiquetage/numeroVendeurApp.js', 'numeroVendeurDe']];
// Les clés que l'app garde dans une AUTRE ligne que `main` (sa propre ligne) : le fond la relit là (`data`), telle que l'app la charge.
const HORS_MAIN = { vrm_room_plan: 'vrm_room' };   // loadRoomPlan (App.jsx) : app_data?id=eq.vrm_room&select=data
const echec = (m) => { console.log('❌ ' + m); process.exit(1); };

// ── 1. Les déclarations de premier niveau, fichier par fichier (App.jsx et les écrans qui en ont été découpés) ──
// La résolution d'un nom suit celle du module : SA déclaration, sinon SON import (App.jsx ⇒ App.jsx, un écran ⇒ cet écran),
// sinon le navigateur. Un renvoi d'App.jsx vers un écran découpé (`const f = async (...a) => (await import('./ecrans/X.js')).f(...a)`)
// est remplacé par la déclaration de l'écran (le code d'avant le découpage, `scripts/_source-app.cjs`).
const APP = path.join(R, 'src/App.jsx');
const mods = new Map();
function module_(abs) {
  if (mods.has(abs)) return mods.get(abs);
  const src = fs.readFileSync(abs, 'utf8'), ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx'] });
  const M = { abs, f: path.relative(R, abs).split(path.sep).join('/'), src, ast, decl: new Map(), imports: new Map(), rang: mods.size };
  mods.set(abs, M);
  for (const n of ast.program.body) {
    const node = n.type === 'ExportNamedDeclaration' && n.declaration ? n.declaration : n;
    if (node.type === 'ImportDeclaration') {
      const v = node.source.value, cible = v.startsWith('.') ? path.resolve(path.dirname(abs), v) : v;
      for (const sp of node.specifiers) M.imports.set(sp.local.name, { cible, imp: sp.type === 'ImportDefaultSpecifier' ? 'default' : sp.type === 'ImportNamespaceSpecifier' ? '*' : (sp.imported.name || sp.imported.value) });
      continue;
    }
    const noms = [];
    if (node.type === 'VariableDeclaration') traverse({ type: 'File', program: { type: 'Program', body: [node], sourceType: 'module', directives: [] } }, { Program(p) { for (const k of Object.keys(p.scope.bindings)) noms.push(k); p.stop(); } });
    else if ((node.type === 'FunctionDeclaration' || node.type === 'ClassDeclaration') && node.id) noms.push(node.id.name);
    else continue;
    for (const nm of noms) M.decl.set(nm, { M, node, nm });
  }
  return M;
}
const estAnalyse = (abs) => abs === APP || (abs.startsWith(path.join(R, 'src/ecrans') + path.sep) && /\.jsx?$/.test(abs));
const RENVOI = /^const \w+ = async \(\.\.\.a\) => \(await import\('\.\/(ecrans\/\w+\.jsx?)'\)\)\.(\w+)\(\.\.\.a\);?$/;
// → { d } (une déclaration) · { ext: { cible, imp } } (un module pur, empaqueté tel quel) · { donne } · { global }
function resoudre(nm, M) {
  if (M.abs === APP && DONNES.includes(nm)) return { donne: nm };
  const d = M.decl.get(nm);
  if (d) {
    const r = RENVOI.exec(M.src.slice(d.node.start, d.node.end).trim());
    if (r && M.abs === APP) { const X = module_(path.join(R, 'src', r[1])); if (!X.decl.has(r[2])) echec(`renvoi vers ${r[1]} : ${r[2]} absent`); return resoudre(r[2], X); }
    return { d };
  }
  const i = M.imports.get(nm);
  if (i) {
    const abs = /\.jsx?$/.test(i.cible) || !i.cible.startsWith('/') ? i.cible : (fs.existsSync(i.cible + '.js') ? i.cible + '.js' : i.cible);
    if (estAnalyse(abs) && i.imp !== '*' && i.imp !== 'default') return resoudre(i.imp, module_(abs));
    if (DONNES.includes(nm) && REDIRIGES.includes(abs)) return { donne: nm };
    return { ext: { cible: abs, imp: i.imp, local: nm } };
  }
  return { global: nm };
}
const refsDe = new Map();
function refs(d) {
  if (refsDe.has(d.node)) return refsDe.get(d.node);
  const out = new Set();
  traverse({ type: 'File', program: { type: 'Program', body: [d.node], sourceType: 'module', directives: [] } }, {
    ReferencedIdentifier(p) { const n = p.node.name; const b = p.scope.getBinding(n); if (!b || b.scope.block.type === 'Program') out.add(n); },
    JSXIdentifier() { echec('du JSX dans la fermeture du tampon : ' + d.nm); },
  });
  refsDe.set(d.node, out); return out;
}
// ── 2. La fermeture des noms ──
const appM = module_(APP);
module_(path.join(R, 'src/ecrans/Impression.js'));
const noeuds = new Set(), externes = new Map(), donnes = new Set(), globaux = new Set(), faits = new Set();
const file = RACINES.map((n) => [n, appM]);
while (file.length) {
  const [n, M] = file.pop(), k = M.abs + '#' + n; if (faits.has(k)) continue; faits.add(k);
  const r = resoudre(n, M);
  if (r.donne) { donnes.add(r.donne); continue; }
  if (r.global) { globaux.add(r.global); continue; }
  if (r.ext) {
    const deja = externes.get(r.ext.local);
    if (deja && (deja.cible !== r.ext.cible || deja.imp !== r.ext.imp)) echec(`deux imports sous le nom ${r.ext.local} (${deja.cible} · ${r.ext.cible})`);
    externes.set(r.ext.local, r.ext); continue;
  }
  if (r.d.nm !== n) echec(`renommé en route : ${n} → ${r.d.nm}`);
  noeuds.add(r.d); for (const x of refs(r.d)) file.push([x, r.d.M]);
}
// Un nom « global » doit être celui du navigateur — jamais un nom de l'app qu'on aurait oublié.
const GLOBAUX_OK = new Set(['window', 'document', 'globalThis', 'Math', 'Number', 'String', 'Array', 'Object', 'JSON', 'Date', 'Error', 'Promise', 'Set', 'Map', 'WeakMap', 'Uint8Array', 'Uint16Array', 'Uint32Array', 'Uint8ClampedArray', 'Int32Array', 'Float32Array', 'Float64Array', 'ArrayBuffer', 'ImageData', 'Blob', 'URL', 'fetch', 'AbortController', 'setTimeout', 'clearTimeout', 'console', 'atob', 'btoa', 'isFinite', 'isNaN', 'parseInt', 'parseFloat', 'Infinity', 'NaN', 'undefined', 'Boolean', 'RegExp', 'Symbol', 'TextEncoder', 'TextDecoder', 'localStorage', 'navigator', 'createImageBitmap', 'queueMicrotask', 'CustomEvent', 'Event', 'Intl', 'encodeURIComponent', 'decodeURIComponent', 'structuredClone', 'Reflect', 'BigInt', 'performance', 'requestAnimationFrame', 'OffscreenCanvas', 'Image', 'TypeError', 'RangeError']);
const inconnus = [...globaux].filter((g) => !GLOBAUX_OK.has(g));
if (inconnus.length) echec('noms ni déclarés ni importés ni du navigateur : ' + inconnus.join(', '));
// ── 3. Le module d'entrée : les imports, puis les déclarations dans l'ordre de l'app ──
const parFichier = new Map();
for (const x of externes.values()) { if (!parFichier.has(x.cible)) parFichier.set(x.cible, []); parFichier.get(x.cible).push([x.imp, x.local]); }
const lignesImport = [...parFichier.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([abs, l]) => {
  const ns = l.find(([imp]) => imp === '*'), def = l.find(([imp]) => imp === 'default'), nom = l.filter(([imp]) => imp !== '*' && imp !== 'default');
  const rel = abs.startsWith(R) ? './' + path.relative(R, abs).split(path.sep).join('/') : abs;
  return [ns ? `import * as ${ns[1]} from ${JSON.stringify(rel)};` : '', def || nom.length ? `import ${def ? def[1] + (nom.length ? ', ' : '') : ''}${nom.length ? `{ ${nom.map(([imp, loc]) => (imp === loc ? loc : `${imp} as ${loc}`)).join(', ')} }` : ''} from ${JSON.stringify(rel)};` : ''].filter(Boolean).join('\n');
});
const ordonnes = [...noeuds].sort((a, b) => (a.M === b.M ? a.node.start - b.node.start : a.M.rang - b.M.rang));
const vus = new Set(), corps = [];
// Un `import('./x.js')` dans une déclaration est relatif à SON fichier : réécrit depuis la racine (même module, même code).
const texteDe = (d) => {
  const rep = [];
  traverse({ type: 'File', program: { type: 'Program', body: [d.node], sourceType: 'module', directives: [] } }, { CallExpression(p) {
    if (p.node.callee.type !== 'Import') return; const a = p.node.arguments[0];
    if (!a || a.type !== 'StringLiteral') echec('import() dynamique illisible dans ' + d.nm);
    if (!a.value.startsWith('.')) return;
    const abs = path.resolve(path.dirname(d.M.abs), a.value);
    if (REDIRIGES.includes(abs) || estAnalyse(abs)) echec(`import() de ${a.value} dans ${d.nm} : un écran de l'app n'est pas empaquetable`);
    rep.push([a.start, a.end, JSON.stringify('./' + path.relative(R, abs).split(path.sep).join('/'))]);
  } });
  let t = d.M.src.slice(d.node.start, d.node.end);
  for (const [a, b, v] of rep.sort((x, y) => y[0] - x[0])) t = t.slice(0, a - d.node.start) + v + t.slice(b - d.node.start);
  return t;
};
for (const d of ordonnes) { if (vus.has(d.node)) continue; vus.add(d.node); corps.push(`// ⟦${d.M.f}⟧\n` + texteDe(d)); }
// Deux déclarations DIFFÉRENTES du même nom dans la fermeture (une par fichier) : interdit (une seule portée dans le paquet).
{ const n = new Map(); for (const d of ordonnes) { if (n.has(d.nm) && n.get(d.nm) !== d.node) echec('déclaré deux fois : ' + d.nm); n.set(d.nm, d.node); }
  for (const nm of externes.keys()) if (n.has(nm)) echec('déclaré ET importé : ' + nm); }
// Les clés que l'app lit dans SA mémoire (`load('…')`, `load(CLE_…)`) : le fond les relit dans la ligne `main`.
const cles = new Set();
const valeurConst = (nm, M = appM) => { const r = resoudre(nm, M); if (r.d && r.d.node.type === 'VariableDeclaration') { const x = r.d.node.declarations.find((y) => y.id.name === nm); if (x && x.init && x.init.type === 'StringLiteral') return x.init.value; } if (r.ext && String(r.ext.cible).startsWith(R)) { const f = fs.existsSync(r.ext.cible) ? r.ext.cible : r.ext.cible + '.js'; if (fs.existsSync(f)) { const m = new RegExp(`export const ${r.ext.imp} = ['"]([^'"]+)['"]`).exec(fs.readFileSync(f, 'utf8')); if (m) return m[1]; } } return null; };
// ── 4. Le module `vrm:ctx` : ce que l'extension donne (rien d'autre n'est écrit à la main) ──
const CTX = `// vrm:ctx — ce que l'app lit de SON navigateur, donné ici par l'extension (scripts/recopier-moteur-tampon-extension.cjs).
import { regleVentes } from './api/_lib/plan-regle.js';
let C = { main: {}, abonnement: null, langue: 'fr' };
export const poserContexte = (c) => { C = Object.assign({ main: {}, abonnement: null, langue: 'fr' }, c || {}); if (!C.main || typeof C.main !== 'object') C.main = {}; };
const aDe = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
// La lecture de l'app (\`load\`, App.jsx) : la valeur rangée, sinon le défaut ; une forme inattendue ⇒ le défaut.
export const load = (k, d) => {
  if (!aDe(C.main, k) || C.main[k] == null) return d;
  const p = JSON.parse(JSON.stringify(C.main[k]));
  if (Array.isArray(d) && !Array.isArray(p)) return d;
  if (d && typeof d === 'object' && !Array.isArray(d) && (p === null || typeof p !== 'object' || Array.isArray(p))) return d;
  return p;
};
export const save = () => {};                       // l'impression de l'extension n'écrit RIEN (ni place gardée, ni réglage)
export const memoriserPositionTampon = () => {};
export const toast = () => {};
export const libererOngletPdf = () => {};
export const _placeurTampon = null;                 // aucun aperçu à la main ici : la place gardée de sa forme, sinon celle de VRM
export const demanderPlacementTampon = async () => null;
// La règle du plan (src/abonnement/planVentes.js) : celle de la réponse du serveur publiée, sinon la règle libre (« pas su » ne bride pas) ;
// l'offre lue ou pas, c'est \`abonnementPublie\` qui le dit (offreLuePourTampon).
export const reglePlanCourante = () => (C.abonnement && typeof C.abonnement === 'object' && C.abonnement.ok !== false ? regleVentes(C.abonnement) : regleVentes(null));
export const abonnementPublie = () => C.abonnement;
export const chargerPdfjs = async () => { const L = globalThis.pdfjsLib; if (!L || typeof L.getDocument !== 'function') throw new Error('pdf.js'); return L; };
// Les mots de l'app (src/i18n/langues/*), les clés que ce code dit — la forme « article » d'abord (§7), puis la langue, puis le français.
const DICO = __DICO__;
const nombre = (v) => { try { return Number(v).toLocaleString(C.langue === 'en' ? 'en-GB' : C.langue + '-' + C.langue.toUpperCase()); } catch (_) { return String(v); } };
const remplir = (s, vars) => (vars ? String(s).replace(/\\{(\\w+)\\}/g, (m, k) => { if (!(k in vars)) return m; const v = vars[k]; return typeof v === 'number' ? nombre(v) : String(v == null ? '' : v); }) : String(s));
export const tr = (cle, vars) => {
  const d = DICO[C.langue] || DICO.fr, f = DICO.fr;
  let e = d[cle + '.art'] != null ? d[cle + '.art'] : d[cle] != null ? d[cle] : f[cle + '.art'] != null ? f[cle + '.art'] : f[cle];
  if (e == null) return cle;
  if (typeof e === 'object') { const n = vars && (vars.n != null ? vars.n : vars.count); e = n === 1 && e.one != null ? e.one : e.other != null ? e.other : Object.values(e)[0]; }
  return remplir(e, vars);
};
export const trOu = (cle, repli, vars) => { const v = tr(cle, vars); return v === cle ? remplir(repli, vars) : v; };
export const t = tr;
`;
const entree = [
  '// ⚠️ FICHIER FABRIQUÉ par scripts/recopier-moteur-tampon-extension.cjs — le code de l\'app (App.jsx, src/ecrans/Impression.js), TEL QUEL.',
  `import { ${[...donnes].sort().join(', ')}, poserContexte } from 'vrm:ctx';`,
  ...lignesImport,
  ...AUSSI.map(([f, n]) => `import { ${n} } from ${JSON.stringify(f)};`),
  ...corps,
  `const CLES_LUES = __CLES__;`,
  `globalThis.__vrmTamponApp = Object.freeze({ v: __EMPREINTE__, pdfjs: ${JSON.stringify(PDFJS.v)}, CLES_LUES, poserContexte, ${[...RACINES, ...AUSSI.map((x) => x[1])].join(', ')} });`,
].join('\n\n');
// Les clés lues : chaque appel `load(x, …)` du code pris, x littéral ou constante de l'app.
for (const d of ordonnes) traverse({ type: 'File', program: { type: 'Program', body: [d.node], sourceType: 'module', directives: [] } }, { CallExpression(p) {
  if (p.node.callee.type !== 'Identifier' || p.node.callee.name !== 'load') return;
  const a = p.node.arguments[0];
  const v = !a ? null : a.type === 'StringLiteral' ? a.value : a.type === 'Identifier' ? valeurConst(a.name, d.M) : null;
  if (!v) echec(`load() d’une clé que le script ne sait pas lire (${d.nm})`);
  cles.add(v);
} });
// (les modules importés qui lisent `load` — numeroVendeurApp.js — ajoutent leurs clés : CLE_REGLAGE_NUMERO_VENDEUR, CLE_NUMEROS_VENDEUR)
for (const [abs] of parFichier) { if (!abs.startsWith(R) || !fs.existsSync(abs)) continue; const s = fs.readFileSync(abs, 'utf8'); if (!/from '\.\.\/App\.jsx'/.test(s)) continue;
  for (const m of s.matchAll(/load\((\w+)/g)) { const k = /^['"]/.test(m[1]) ? null : (() => { const mm = new RegExp(`(?:export )?const ${m[1]} = ['"]([^'"]+)['"]`).exec(s) || (() => { const im = new RegExp(`import \\{[^}]*\\b${m[1]}\\b[^}]*\\} from '([^']+)'`).exec(s); if (!im) return null; const f2 = path.resolve(path.dirname(abs), im[1]); return fs.existsSync(f2) ? new RegExp(`export const ${m[1]} = ['"]([^'"]+)['"]`).exec(fs.readFileSync(f2, 'utf8')) : null; })(); return mm ? mm[1] : null; })(); if (!k) echec('load() d’une clé illisible dans ' + abs); cles.add(k); } }
// Une clé lue doit être SYNCHRONISÉE (dans la ligne `main`) : sinon l'extension ne la verrait jamais.
{ const app = appM.src, i = app.indexOf('const SYNC_KEYS = ['), j = app.indexOf('\n];', i), sync = app.slice(i, j);
  const parNom = new Set([...sync.replace(/\/\/[^\n]*/g, '').matchAll(/\b([A-Z][A-Z0-9_]+)\b/g)].map((m) => valeurConst(m[1])).filter(Boolean));
  for (const k of cles) if (!HORS_MAIN[k] && !sync.includes(`'${k}'`) && !parNom.has(k)) echec(`la clé « ${k} » lue par le tampon n’est pas synchronisée (SYNC_KEYS) : l’extension ne la lit pas`); }
// ── 5. Le paquet ──
const lireDico = (lg, f) => { const s = fs.readFileSync(f, 'utf8').replace(/^\s*export default\s*/m, 'module.exports = '); const m = { exports: {} }; try { new Function('module', s)(m); } catch (_) { return {}; } return m.exports && typeof m.exports === 'object' ? m.exports : {}; };
async function paquet(dico) {
  const virtuel = { name: 'vrm-ctx', setup(b) {
    b.onResolve({ filter: /^vrm:ctx$/ }, () => ({ path: 'vrm:ctx', namespace: 'vrm' }));
    // pdf-lib : CELLE de l'extension (pdf-lib.min.js 1.17.1, la même que celle de l'app, octet pour octet — node_modules/pdf-lib).
    b.onResolve({ filter: /^pdf-lib$/ }, () => ({ path: 'pdf-lib', namespace: 'vrm' }));
    b.onLoad({ filter: /^pdf-lib$/, namespace: 'vrm' }, () => ({ contents: "module.exports = globalThis.PDFLib;", loader: 'js' }));
    b.onLoad({ filter: /^vrm:ctx$/, namespace: 'vrm' }, () => ({ contents: CTX.replace('__DICO__', JSON.stringify(dico)), loader: 'js', resolveDir: R }));
    b.onResolve({ filter: /.*/ }, (a) => { if (a.namespace === 'vrm' || !a.path.startsWith('.')) return undefined; const p = path.resolve(a.resolveDir, a.path); return REDIRIGES.includes(p) ? { path: 'vrm:ctx', namespace: 'vrm' } : undefined; });
  } };
  // L'extension ne charge rien d'un CDN : l'adresse que la PAGE de l'app a le droit de lire ne voyage pas (la boutique y verrait du code distant).
  const sansCdn = { name: 'sans-cdn', setup(b) { b.onLoad({ filter: /[\\/]lisibleParLaPage\.js$/ }, (a) => { const t = fs.readFileSync(a.path, 'utf8'), x = t.replace(/^  'https:\/\/cdn\.jsdelivr\.net',\n/m, ''); if (x === t) echec('lisibleParLaPage.js : la ligne du CDN est introuvable'); return { contents: x, loader: 'js' }; }); } };
  const r = await esbuild.build({ stdin: { contents: entree, resolveDir: R, sourcefile: 'moteur-tampon.js', loader: 'js' }, bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020', legalComments: 'none', charset: 'utf8', plugins: [virtuel, sansCdn], logLevel: 'silent' });
  return r.outputFiles[0].text;
}
(async () => {
  if (!VERS) for (const [f, h] of Object.entries(PDFJS.fichiers)) { const p = path.join(R, 'vinted-sync-extension', PDFJS.dossier, f); if (!fs.existsSync(p)) echec('pdf.js embarqué absent : ' + p); const x = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'); if (x !== h) echec(`pdf.js embarqué n’est pas le ${PDFJS.v} publié : ${f}`); }
  const vApp = /const PDFJS_V = '([^']+)'/.exec(appM.src); if (!vApp || vApp[1] !== PDFJS.v) echec(`l’app charge pdf.js ${vApp && vApp[1]}, l’extension embarque ${PDFJS.v} : mettre les deux à la même version`);
  // Premier passage : les clés de mots que le paquet dit, puis leur texte dans les 5 langues.
  const brut = await paquet({ fr: {} });
  const dicos = {}; for (const lg of LANGUES) { dicos[lg] = {}; const d = path.join(R, 'src/i18n/langues', lg); for (const f of fs.readdirSync(d)) if (f.endsWith('.js')) Object.assign(dicos[lg], lireDico(lg, path.join(d, f))); }
  const cand = new Set([...brut.matchAll(/["'`]([a-zA-Z][\w]*(?:\.[\w]+)+)["'`]/g)].map((m) => m[1]));
  const dico = {}; for (const lg of LANGUES) { dico[lg] = {}; for (const k of [...cand].sort()) for (const kk of [k, k + '.art']) if (dicos[lg][kk] != null) dico[lg][kk] = dicos[lg][kk]; }
  let js = await paquet(dico);
  const empreinte = crypto.createHash('sha256').update(entree).digest('hex').slice(0, 16);
  js = js.replace('__CLES__', JSON.stringify({ main: [...cles].filter((k) => !HORS_MAIN[k]).sort(), lignes: Object.fromEntries([...cles].filter((k) => HORS_MAIN[k]).sort().map((k) => [k, HORS_MAIN[k]])) })).replace('__EMPREINTE__', JSON.stringify(empreinte));
  const tete = `// ═══ LE TAMPON DE L'APP (vrm.center), RECOPIÉ — NE PAS MODIFIER À LA MAIN ════════════════════════════════════════════════\n// Fabriqué par scripts/recopier-moteur-tampon-extension.cjs depuis src/App.jsx et src/ecrans/Impression.js (${noeuds.size} déclarations,\n// telles quelles) + src/impression/*.js. Empreinte ${empreinte}. Vérifié par \`--verifie\` et scripts/audit-tampon-extension.cjs.\n// Injecté À LA DEMANDE (impression) après pdf-lib.min.js et pdf.min.js ; rend globalThis.__vrmTamponApp.\n`;
  const sortie = tete + js;
  if (VERS) { fs.writeFileSync(VERS, sortie); console.log(`✅ moteur écrit : ${VERS}`); return; }
  // Les clés que le fond relit pour l'onglet (background.js, `TAMPON_CLES`) : la MÊME liste que le moteur.
  const BG = path.join(R, 'vinted-sync-extension', 'background.js'), bg = fs.readFileSync(BG, 'utf8');
  const D0 = '// <tampon-cles>', D1 = '// </tampon-cles>', ancre = 'async function etiquetteContexte()';
  const bloc = `${D0} — RECOPIÉES par scripts/recopier-moteur-tampon-extension.cjs : ce que le tampon de l'app lit de SON navigateur (load).\nconst TAMPON_CLES = ${JSON.stringify({ main: [...cles].filter((k) => !HORS_MAIN[k]).sort(), lignes: Object.fromEntries([...cles].filter((k) => HORS_MAIN[k]).sort().map((k) => [k, HORS_MAIN[k]])) })};\n${D1}`;
  const x0 = bg.indexOf(D0), x1 = bg.indexOf(D1);
  const bgNeuf = x0 >= 0 && x1 > x0 ? bg.slice(0, x0) + bloc + bg.slice(x1 + D1.length) : (() => { const i = bg.indexOf(ancre); if (i < 0) echec('ancre absente de background.js : ' + ancre); return bg.slice(0, i) + bloc + '\n' + bg.slice(i); })();
  if (process.argv.includes('--verifie')) {
    const avant = fs.existsSync(SORTIE) ? fs.readFileSync(SORTIE, 'utf8') : '';
    if (avant !== sortie || bg !== bgNeuf) echec('le tampon de l’extension n’est plus celui de l’app : node scripts/recopier-moteur-tampon-extension.cjs');
    console.log(`✅ tampon de l’app recopié à l’identique (${noeuds.size} déclarations, ${cles.size} clés lues, pdf.js ${PDFJS.v})`); return;
  }
  fs.writeFileSync(SORTIE, sortie); fs.writeFileSync(BG, bgNeuf);
  console.log(`✅ ${path.relative(R, SORTIE)} : ${noeuds.size} déclarations de l’app, ${(sortie.length / 1024).toFixed(0)} Ko, clés lues : ${[...cles].sort().join(', ')}`);
  if (process.argv.includes('--liste')) console.log([...noeuds].map((d) => d.nm).sort().join(' '));
})().catch((e) => echec(e && e.stack || e));
