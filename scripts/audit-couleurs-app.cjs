// ════════════════════════════════════════════════════════════════════════════
//  « FAIT LA MÊME COULEUR QUE L'APP » — LES COULEURS DU PANNEAU DE L'EXTENSION = CELLES DE L'APP (1er déc., ext. 5.473)
//
//  Julien (capture du panneau, 1er déc.) : « non enlève c'est de la merde et fait la même couleur que l'app ». Les jetons
//  de l'extension (vinted-sync-extension/vrm-ui.js : APP_CLAIR, APP_SOMBRE) sont une COPIE de src/natif/jetons.css ; ce
//  contrôle les compare, valeur par valeur, pour qu'ils ne dérivent plus. On EXÉCUTE vrm-ui.js (vm) et on lit jetons.css :
//   A1. chaque jeton partagé (fond, cartes, filets, encre et ses gris, appui, inverse, ambre, gris, doublon) a la MÊME
//       valeur que l'app, en clair (`:root`) et en sombre (`:root[data-theme="dark"]`) ;
//   A2. exceptions VOULUES, et elles seules : l'accent et le plein sont le TEAL de l'app (`--n-accent` de jetons.css, planche
//       du 30 déc.) ; le vert et le teal d'état sont l'ENCRE et ses gris (aucun vert, aucun orange : décision du 1er déc.) ;
//   A3. aucune couleur verte, orange ou ambre dans la feuille « couleurs de l'app » (teinte 20°–170°, saturation ≥ 25 %) ;
//       le rouge n'y est que le doublon de N° ;
//   A4. la feuille est posée EN DERNIER dans chaque racine (`monter` → `couleursApp`) : elle gagne sur les feuilles d'avant ;
//   A5. la page « Notifications » n'est plus dans le panneau (menu, page, lien) — elle retombe sur Accueil.
//  §6.1 : `--racine <arbre d'avant>` ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const args = process.argv.slice(2);
const iR = args.indexOf('--racine');
const RACINE = iR >= 0 ? path.resolve(args[iR + 1]) : path.join(__dirname, '..');
const EXT = path.join(RACINE, 'vinted-sync-extension');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`); } };

// Les jetons de l'app (la vérité), lus dans le dépôt COURANT (jamais dans l'arbre jugé).
const J = fs.readFileSync(path.join(__dirname, '..', 'src', 'natif', 'jetons.css'), 'utf8');
function bloc(sel) {
  const i = J.indexOf(sel + ' {'); if (i < 0) return {};
  let d = 0, k = J.indexOf('{', i), f = k;
  for (; f < J.length; f++) { if (J[f] === '{') d++; else if (J[f] === '}') { d--; if (!d) break; } }
  const corps = J.slice(k + 1, f).replace(/\/\*[\s\S]*?\*\//g, '');
  const out = {}; for (const m of corps.matchAll(/--(n-[a-z0-9-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}
const J_CLAIR = bloc(':root'), J_SOMBRE = Object.assign({}, J_CLAIR, bloc(':root[data-theme="dark"]'));
// (9 déc., design v4 validé par Julien) La vérité des couleurs de l'app est la v4 : les jetons `--n-v3-*` de src/natif/v3.css
// (clair = `:root`, sombre = `:root[data-theme="dark"]`), que l'app pose sur ses écrans. Chaque jeton partagé du panneau en
// est tiré ; le doublon de N° reste celui de jetons.css.
const V3 = fs.readFileSync(path.join(__dirname, '..', 'src', 'natif', 'v3.css'), 'utf8');
function blocV3(sel) {
  const i = V3.indexOf(sel + ' {'); if (i < 0) return {};
  const k = V3.indexOf('{', i), f = V3.indexOf('}', k);
  const out = {}; for (const m of V3.slice(k + 1, f).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/--n-v3-([a-z0-9-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}
const versApp = (v, j) => ({ 'n-fond': v.fond, 'n-carte': v.surface, 'n-carte-2': v['surface-2'], 'n-bord': v.bord, 'n-trait': v.trait, 'n-encre': v.encre, 'n-texte': v.encre,
  'n-encre-2': v.gris, 'n-encre-3': v.faible, 'n-appui': v['surface-2'], 'n-ambre': v.encre, 'n-ambre-fond': v['surface-2'], 'n-ambre-bord': v.trait,
  'n-gris': v['gris-2'], 'n-gris-fond': v['surface-2'], 'n-gris-bord': v.trait, 'n-inverse': v.actif, 'n-sur-inverse': v['sur-actif'], 'n-doublon': j['n-doublon'], 'n-accent': j['n-accent'] });
const V3_CLAIR = blocV3(':root'), V3_SOMBRE = Object.assign({}, V3_CLAIR, blocV3(':root[data-theme="dark"]'));
const APP_CLAIR = versApp(V3_CLAIR, J_CLAIR), APP_SOMBRE = versApp(V3_SOMBRE, J_SOMBRE);
const norme = (v) => String(v || '').toUpperCase().replace(/\s+/g, '').replace(/\/\./g, '/0.');

// L'extension, exécutée.
let U = null;
try {
  const ctx = { console, navigator: { language: 'fr' }, chrome: { i18n: { getUILanguage: () => 'fr' }, runtime: {} }, location: { hostname: 'banc' } };
  ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8'), ctx);
  U = ctx.VRM_UI;
} catch (e) { U = null; }
const EX_CLAIR = U && U.APP_CLAIR, EX_SOMBRE = U && U.APP_SOMBRE;
console.log('\nA1. Les jetons partagés = ceux de la v4 (src/natif/v3.css), le doublon de jetons.css');
dit(!!(EX_CLAIR && EX_SOMBRE), 'vrm-ui.js publie APP_CLAIR et APP_SOMBRE');
const PARTAGES = ['n-fond', 'n-carte', 'n-carte-2', 'n-bord', 'n-trait', 'n-encre', 'n-texte', 'n-encre-2', 'n-encre-3', 'n-appui', 'n-ambre', 'n-ambre-fond', 'n-ambre-bord',
  'n-gris', 'n-gris-fond', 'n-gris-bord', 'n-inverse', 'n-sur-inverse', 'n-doublon'];
for (const [nom, app, ex] of [['clair', APP_CLAIR, EX_CLAIR], ['sombre', APP_SOMBRE, EX_SOMBRE]]) {
  const ecarts = PARTAGES.filter((k) => !app[k] || !ex || norme(app[k]) !== norme(ex[k])).map((k) => `${k}: app ${app[k]} ≠ ext ${ex && ex[k]}`);
  dit(!ecarts.length, `${nom} : ${PARTAGES.length} jetons identiques à l'app`, ecarts.join(' · '));
}
console.log('\nA2. Exceptions voulues : l’accent et le plein = le teal de l’app ; « fait » = l’encre (aucun vert)');
for (const [nom, ex, app] of [['clair', EX_CLAIR, APP_CLAIR], ['sombre', EX_SOMBRE, APP_SOMBRE]]) {
  dit(!!ex && !!app['n-accent'] && norme(ex['n-accent']) === norme(app['n-accent']) && ex['n-plein'] === ex['n-accent'] && ex['n-vert'] === ex['n-encre'], `${nom} : accent = plein = le teal de l’app (${app['n-accent']}), « fait » = l’encre`, ex && JSON.stringify({ a: ex['n-accent'], p: ex['n-plein'], v: ex['n-vert'] }));
}
console.log('\nA3. Aucune couleur verte, orange ou ambre');
function hsl(c) {
  let r, g, b; const s = String(c).trim();
  let m = /^#([0-9a-f]{6})$/i.exec(s);
  if (m) { r = parseInt(m[1].slice(0, 2), 16); g = parseInt(m[1].slice(2, 4), 16); b = parseInt(m[1].slice(4), 16); }
  else if ((m = /^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/i.exec(s))) { r = +m[1]; g = +m[2]; b = +m[3]; } else return null;
  r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return { h: 0, s: 0, l }; const sa = d / (1 - Math.abs(2 * l - 1));
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
  return { h, s: sa, l };
}
const css = (U && U.CSS_COULEURS_APP) || '';
const couleurs = [...css.matchAll(/#[0-9a-f]{6}\b|rgba?\([^)]*\)/gi)].map((m) => m[0]);
const vives = couleurs.filter((c) => { const x = hsl(c); return x && x.s >= 0.25 && x.l > 0.08 && x.l < 0.95 && x.h >= 20 && x.h <= 170; });
const rouges = couleurs.filter((c) => { const x = hsl(c); return x && x.s >= 0.25 && x.l > 0.08 && x.l < 0.95 && (x.h < 20 || x.h > 330); });
dit(couleurs.length > 20 && !vives.length, `aucun vert ni orange (${couleurs.length} couleurs lues)`, [...new Set(vives)].join(' · '));
const doublons = [EX_CLAIR && EX_CLAIR['n-doublon'], EX_SOMBRE && EX_SOMBRE['n-doublon']].map(norme);
dit(rouges.every((c) => doublons.includes(norme(c))), 'le rouge = le doublon de N° seulement', [...new Set(rouges)].join(' · '));
console.log('\nA4. Posée en dernier dans chaque racine');
const UIsrc = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const mt = /function monter\(racine\) \{[\s\S]*?\n  \}/.exec(UIsrc);
dit(!!mt && /couleursApp\(racine\)/.test(mt[0]) && /appendChild\(st\)/.test((/function couleursApp\(racine\) \{[\s\S]*?\n  \}/.exec(UIsrc) || [''])[0]), '`monter` pose la feuille de l’app à la FIN de la racine');
console.log('\nA5. La page « Notifications » est retirée du panneau');
const B = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8').replace(/\/\/[^\n]*/g, '');
const onglets = (/const ONGLETS5 = \[([^\]]*)\]/.exec(B) || ['', ''])[1];
dit(!!onglets && !/'notifications'/.test(onglets), 'pas dans les onglets du panneau', onglets);
dit(!/nav\('notifications'\)|tab\('notifications'|function notificationsHtml|data-notif-type/.test(B), 'ni menu, ni onglet, ni page, ni filtres');
dit(/notifications: 'accueil'/.test(B), 'un lien « page=notifications » retombe sur Accueil');

console.log(ko ? `\n❌ audit-couleurs-app : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-couleurs-app : ${ok} vert(s), 0 rouge(s)`);
process.exit(ko ? 1 : 0);
