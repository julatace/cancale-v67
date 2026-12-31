#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUCUN NOM HORS PORTÉE DANS L'APP NI L'EXTENSION — node scripts/audit-portee-modules.cjs [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// (20 nov., chasse-bugs) `npm run build` ne voit pas un nom LU qui n'est déclaré nulle part (CLAUDE.md §4.8) : Vite
// compile, l'écran tombe à l'exécution (ReferenceError). Mesuré : `src/accueil-mouvement.js` ré-exportait
// `useMoinsDeMouvement` (`export { x } from '…'`, qui ne crée AUCUN nom local) et `useScene` l'appelait ⇒ chaque
// scène de la page d'accueil plantait depuis le 16 nov.
// Méthode : chaque fichier de src/, api/ et vinted-sync-extension/ est lu par Babel ; chaque identifiant LU doit être
// lié à une portée (déclaration, import, paramètre) ou être un global connu du navigateur / du service worker / de
// Node. `--prouve` : retirer l'import corrigé ⇒ rouge.
'use strict';
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..');
const parser = require(path.join(R, 'node_modules', '@babel', 'parser'));
const traverse = require(path.join(R, 'node_modules', '@babel', 'traverse')).default;

// Les globaux d'un navigateur, d'un service worker MV3 et de Node que le code lit (tout le reste doit être déclaré).
const GLOBAUX = new Set(Object.getOwnPropertyNames(globalThis).concat(`chrome browser self window document navigator location fetch
  Request Response Headers importScripts clients registration caches crypto atob btoa console localStorage sessionStorage indexedDB
  Blob File FileReader FormData AbortController DOMParser XMLSerializer MutationObserver IntersectionObserver ResizeObserver PerformanceObserver FontFace
  CustomEvent Event KeyboardEvent MouseEvent PointerEvent TouchEvent DragEvent InputEvent FocusEvent WheelEvent ErrorEvent
  PromiseRejectionEvent StorageEvent BeforeUnloadEvent HashChangeEvent PopStateEvent DataTransfer ClipboardItem ClipboardEvent Image Option Audio
  HTMLElement HTMLInputElement HTMLTextAreaElement HTMLSelectElement HTMLCanvasElement HTMLImageElement HTMLVideoElement
  HTMLAnchorElement HTMLDialogElement HTMLButtonElement HTMLFormElement HTMLScriptElement HTMLLinkElement HTMLIFrameElement
  HTMLMediaElement SVGElement ShadowRoot Element Node NodeFilter Text DocumentFragment Range Selection getSelection CSS CSSStyleSheet
  getComputedStyle requestAnimationFrame cancelAnimationFrame requestIdleCallback cancelIdleCallback performance history screen
  alert confirm prompt matchMedia innerWidth innerHeight outerWidth scrollX scrollY pageYOffset scrollTo devicePixelRatio
  visualViewport top parent opener frames origin open close postMessage addEventListener removeEventListener dispatchEvent name
  status XMLHttpRequest WebSocket EventSource BroadcastChannel MessageChannel Notification ServiceWorkerRegistration PushManager
  NavigationPreloadManager ReadableStream TransformStream CompressionStream DecompressionStream Worker OffscreenCanvas
  createImageBitmap ImageData ImageDecoder VideoFrame Path2D DOMMatrix DOMMatrixReadOnly CanvasRenderingContext2D MediaRecorder
  MediaStream AudioContext webkitAudioContext SpeechRecognition webkitSpeechRecognition BarcodeDetector PublicKeyCredential
  IDBKeyRange EventTarget ScrollTimeline ViewTransition Translator LanguageDetector ontouchstart onerror arguments undefined
  module require process exports __dirname __filename Buffer __BUILD__ __VRM_COPIE_MUTATION__`.split(/\s+/).filter(Boolean)));

// (24 nov., main-vert) Les BIBLIOTHÈQUES TIERCES embarquées telles quelles (minifiées, pas notre code ; leur UMD teste
// `define`/`UZIP` à sa façon) : nommées une par une, avec leur raison — jamais un motif large.
const TIERS = new Set([
  'vinted-sync-extension/pdf-lib.min.js',   // pdf-lib (MIT), embarqué par 5.420 pour « un seul PDF » (vrm-pdf.js)
]);
function fichiers() {
  const out = [];
  const voir = (d) => {
    let noms = []; try { noms = fs.readdirSync(path.join(R, d)); } catch (_) { return; }
    for (const n of noms) {
      const rel = path.join(d, n);
      const st = fs.statSync(path.join(R, rel));
      if (st.isDirectory()) { if (!/node_modules|i18n[\\/]langues|vendor/.test(rel)) voir(rel); }
      else if (/\.(jsx?|mjs)$/.test(n) && !TIERS.has(rel.split(path.sep).join('/'))) out.push(rel);
    }
  };
  voir('src'); voir('api'); voir('vinted-sync-extension');
  return out;
}

function horsPortee(rel, texte) {
  const ext = rel.startsWith('vinted-sync-extension') && !/\.mjs$/.test(rel);
  let ast;
  try { ast = parser.parse(texte, { sourceType: ext ? 'script' : 'module', plugins: ['jsx'], errorRecovery: true, allowReturnOutsideFunction: true }); }
  catch (e) { return [`(illisible : ${e.message.slice(0, 80)})`]; }
  const manque = [];
  traverse(ast, {
    ReferencedIdentifier(p) {
      const n = p.node.name;
      if (GLOBAUX.has(n) || p.scope.hasBinding(n, true)) return;
      if (p.parentPath.isMemberExpression({ property: p.node }) && !p.parent.computed) return;
      // `typeof x` : un test d'existence, permis.
      if (p.parentPath.isUnaryExpression({ operator: 'typeof' })) return;
      // (24 nov., main-vert) `typeof x === 'function' && x(…)` : l'appel est GARDÉ par ce test d'existence (aucune ReferenceError
      // possible) — la fonction d'une autre script du même monde (ex. `vrmVerifVisible`, déclarée par vrm-badge.js).
      { let q = p;
        while (q.parentPath && !q.parentPath.isStatement() && !q.parentPath.isFunction()) {
          const par = q.parentPath;
          if (par.isLogicalExpression({ operator: '&&' }) && par.node.right === q.node) {
            const g = par.node.left;
            const garde = (e) => e && e.type === 'BinaryExpression' && (e.operator === '===' || e.operator === '==') && e.left.type === 'UnaryExpression' && e.left.operator === 'typeof'
              && e.left.argument.type === 'Identifier' && e.left.argument.name === n && e.right.type === 'StringLiteral' && e.right.value === 'function';
            if (garde(g) || (g.type === 'LogicalExpression' && g.operator === '&&' && (garde(g.left) || garde(g.right)))) return;
          }
          q = par;
        } }
      // (31 déc., 5.823.2) `globalThis.X && X.f(…)` ou `globalThis.X && X.f ? X.f(…) : …` : gardé par la lecture de l'objet global (jamais
      // de ReferenceError) — un autre script du même monde l'y pose (vrm-cloud.js ⇒ vrm-badge.js). Sans cette garde EXACTE : rouge.
      { const lu = (e) => !!e && ((e.type === 'MemberExpression' && !e.computed && e.object.type === 'Identifier' && e.object.name === 'globalThis' && e.property.name === n)
          || (e.type === 'LogicalExpression' && e.operator === '&&' && (lu(e.left) || lu(e.right))));
        let q = p, ok = false;
        while (!ok && q.parentPath && !q.parentPath.isStatement() && !q.parentPath.isFunction()) {
          const par = q.parentPath;
          ok = (par.isLogicalExpression({ operator: '&&' }) && par.node.right === q.node && lu(par.node.left)) || (par.isConditionalExpression() && par.node.consequent === q.node && lu(par.node.test));
          q = par;
        }
        if (ok) return; }
      manque.push(`${n} (l.${p.node.loc ? p.node.loc.start.line : '?'})`);
    },
  });
  return [...new Set(manque)];
}

function verifier(lire) {
  const rouges = [];
  for (const rel of fichiers()) {
    const m = horsPortee(rel, lire(rel));
    if (m.length) rouges.push(`${rel} : ${m.slice(0, 5).join(', ')}`);
  }
  return rouges;
}

const lireVrai = (rel) => fs.readFileSync(path.join(R, rel), 'utf8');
if (process.argv.includes('--prouve')) {
  const mute = (rel) => {
    const t = lireVrai(rel);
    return rel === path.join('src', 'accueil-mouvement.js') ? t.replace(/^import \{ useMoinsDeMouvement, useSansSouris \} from '\.\/accueil-media\.js';\n/m, '') : t;
  };
  const r = verifier(mute);
  const ok = r.some((x) => /accueil-mouvement\.js : useMoinsDeMouvement/.test(x));
  console.log(`${ok ? '✅' : '❌'} mutation « ré-export sans import » ⇒ ${ok ? 'ROUGE' : 'encore vert'}`);
  // (31 déc.) la garde `globalThis.X` : exacte, du bon côté, du bon nom.
  let mal = 0;
  for (const [nom, code, veut] of [['gardé par &&', 'globalThis.X_A && X_A.f(1);', 0], ['gardé par ?', 'globalThis.X_A && X_A.g ? X_A.g(1) : 0;', 0], ['aucune garde', 'X_A.f(1);', 1],
    ['garde d’un autre nom', 'globalThis.X_B && X_A.f(1);', 1], ['lu dans la branche « sinon »', 'globalThis.X_A ? 0 : X_A.f(1);', 1], ['garde par ||', 'globalThis.X_A || X_A.f(1);', 1]]) {
    const n = horsPortee(path.join('vinted-sync-extension', '_essai.js'), code).length, bon = (n > 0) === (veut > 0); if (!bon) mal++;
    console.log(`${bon ? '✅' : '❌'} ${nom} ⇒ ${n ? 'ROUGE' : 'vert'}`);
  }
  process.exit(ok && !mal ? 0 : 1);
}
const r = verifier(lireVrai);
for (const x of r) console.log('❌ ' + x);
console.log(r.length ? `❌ audit-portee-modules : ${r.length} fichier(s) lisent un nom déclaré nulle part` : '✅ audit-portee-modules : chaque nom lu est déclaré, importé ou global');
process.exit(r.length ? 1 : 0);
