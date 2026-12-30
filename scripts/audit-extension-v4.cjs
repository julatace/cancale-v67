// ════════════════════════════════════════════════════════════════════════════
//  « LE DESIGN v4 PARTOUT DANS L'EXTENSION » (9 déc.)
//
//  Julien a validé dans l'app le dessin v4 « sobre, minimaliste » (src/natif/v4.jsx, v4.css, jetons --n-v3-* de v3.css) :
//  page #0B0B0D, cartes #17171A SANS bordure, surface 2 #202024, filet #26262B, encre #F5F5F7, gris #8E8E95 ; UN plein
//  blanc (texte noir) à rayon 12 (21 déc. : plus de capsule ; filtre choisi = tuile + diode) ; listes rayon 22 ; plaque N° sur la surface 2 ; le clair = la même chose inversée.
//  L'extension prend le même dessin (seulement le dessin : aucun texte, aucune fonction, aucune garde). On juge :
//   V1. les jetons de l'extension (vrm-ui.js EXÉCUTÉ : APP_SOMBRE, APP_CLAIR) sont ceux de la v4 ;
//   V2. la feuille posée EN DERNIER dans chaque racine (CSS_COULEURS_APP) porte les formes v4 : plein blanc à rayon plein
//       sans ombre ni dégradé, 54 de haut, listes rayon 22 sans bordure, plaque N° plate sur la surface 2, pilule choisie
//       blanche ;
//   V3. les anciennes couleurs (l'ardoise #22262B/#2E3339/#383E45…, le gris de vrm.center #1C1C20/#2A2A2F, le bleu
//       #3D7BFF, le vert sapin #0F6B4C, le teal #203b43, l'orange #d97706) ne sont plus écrites dans les surfaces dessinées ;
//   V4. la fenêtre de l'icône (popup.html) et la page « autre outil » (tiers.html) ont les formes v4 ;
//   V5. contraste ≥ 4,5:1 : encre et gris sur la page et la carte, le texte du plein sur le plein — sombre ET clair.
//  §6.1 : `--racine <arbre d'avant>` ⇒ rouge ; `--prouve` : chaque mutation (une règle réaffaiblie) ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const args = process.argv.slice(2);
const iR = args.indexOf('--racine');
const RACINE = iR >= 0 ? path.resolve(args[iR + 1]) : path.join(__dirname, '..');
const EXT = path.join(RACINE, 'vinted-sync-extension');
const lire = (f) => { try { return fs.readFileSync(path.join(EXT, f), 'utf8'); } catch (_) { return ''; } };

if (args.includes('--prouve')) {
  const FICHIERS = ['vrm-ui.js', 'vrm-action.js', 'popup.html', 'tiers.html', 'tiers-parcours.js', 'vrm-depot-aussi.js', 'vrm-appris.js', 'ebay-etiquette.js', 'content.js', 'vrm-dressing.js', 'vc-depot.js'];
  const MUT = [
    ['la page redevient ardoise', 'vrm-ui.js', (t) => t.replace("'n-fond': '#0B0B0D'", "'n-fond': '#22262B'")],
    ['le plein redevient noir en sombre', 'vrm-ui.js', (t) => t.replace("'n-accent': '#7CC9CE', 'n-plein': '#7CC9CE'", "'n-accent': '#7CC9CE', 'n-plein': '#16181D'")],
    ['le plein redevient une capsule', 'vrm-ui.js', (t) => t.replace("box-shadow: none !important;\n    border-radius: 12px !important;", "box-shadow: none !important;\n    border-radius: 999px !important;")],
    ['le filtre choisi redevient un aplat blanc', 'vrm-ui.js', (t) => t.replace("background-color: color-mix(in srgb, var(--n-encre) 12%, transparent) !important; color: var(--n-encre) !important;\n    background-image: radial-gradient", "background-color: var(--n-plein) !important; color: var(--n-sur-plein) !important;\n    background-image: radial-gradient")],
    ['le plein retombe à 44', 'vrm-ui.js', (t) => t.replace('.vu-plein { min-height: 54px;', '.vu-plein { min-height: 44px;')],
    ['les listes reprennent une bordure', 'vrm-ui.js', (t) => t.replace('.vu-aa-l {\n    border: 0 !important; border-radius: 22px !important;', '.vu-aa-l {\n    border: 1px solid var(--n-trait) !important; border-radius: 12px !important;')],
    ['l’ardoise remise dans l’écran plein', 'vrm-action.js', (t) => t.replace('var(--n-fond, #0B0B0D)', 'var(--n-fond, #22262B)')],
    ['le bleu remis sur Vestiaire', 'vc-depot.js', (t) => t.replace('background:#F5F5F7;color:#000;border-radius:27px', 'background:#3D7BFF;color:#fff;border-radius:9px')],
    ['la fenêtre de l’icône revient à 44 × 8', 'popup.html', (t) => t.replace('.plein, .contour { min-height: 54px; border-radius: 12px;', '.plein, .contour { min-height: 44px; border-radius: 8px;')],
    ['le gris de vrm.center remis sur tiers.html', 'tiers.html', (t) => t.replace('--fond: #0B0B0D;', '--fond: #1C1C20;')],
  ];
  let bon = 0;
  for (const [nom, f, m] of MUT) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-v4-'));
    fs.mkdirSync(path.join(tmp, 'vinted-sync-extension'));
    for (const x of FICHIERS) if (fs.existsSync(path.join(EXT, x))) fs.copyFileSync(path.join(EXT, x), path.join(tmp, 'vinted-sync-extension', x));
    const p = path.join(tmp, 'vinted-sync-extension', f), avant = fs.readFileSync(p, 'utf8'), apres = m(avant);
    if (apres === avant) { console.log(`❌ mutation « ${nom} » : introuvable`); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, apres);
    const r = require('child_process').spawnSync(process.execPath, [__filename, '--racine', tmp], { encoding: 'utf8' });
    fs.rmSync(tmp, { recursive: true, force: true });
    if (r.status === 1) { bon++; console.log(`✅ mutation « ${nom} » ⇒ rouge`); } else console.log(`❌ mutation « ${nom} » non détectée`);
  }
  console.log(bon === MUT.length ? `\n✅ audit-extension-v4 --prouve : ${bon}/${MUT.length}` : `\n❌ audit-extension-v4 --prouve : ${bon}/${MUT.length}`);
  process.exit(bon === MUT.length ? 0 : 1);
}

let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`); } };
const sans = (t) => String(t).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/[^\n]*$/gm, '');

// ── V1. Les jetons, vrm-ui.js exécuté ──────────────────────────────────────────
let U = null;
try {
  const ctx = { console, navigator: { language: 'fr' }, chrome: { i18n: { getUILanguage: () => 'fr' }, runtime: {} }, location: { hostname: 'banc' } };
  ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext(lire('vrm-ui.js'), ctx);
  U = ctx.VRM_UI;
} catch (_) { U = null; }
const V4 = {
  // (17 déc., train #2226) « Noir vivant » (src/natif/v3.css, sombre) : encre #FFFFFF, gris #9A9AA1 — la v4 d'aujourd'hui.
  sombre: { 'n-fond': '#0B0B0D', 'n-carte': '#17171A', 'n-carte-2': '#202024', 'n-trait': '#26262B', 'n-encre': '#FFFFFF', 'n-encre-2': '#9A9AA1', 'n-plein': '#7CC9CE', 'n-sur-plein': '#0E0F11' },   // (30 déc.) le plein = le teal de la planche
  clair: { 'n-fond': '#F2F2F4', 'n-carte': '#FFFFFF', 'n-carte-2': '#EDEDF0', 'n-trait': '#E6E6EA', 'n-encre': '#16181D', 'n-encre-2': '#6B6B73', 'n-plein': '#0D6A6B', 'n-sur-plein': '#FFFFFF' },
};
console.log('\nV1. Les jetons de l’extension = ceux de la v4');
for (const [nom, ex] of [['sombre', U && U.APP_SOMBRE], ['clair', U && U.APP_CLAIR]]) {
  const ecarts = Object.entries(V4[nom]).filter(([k, v]) => !ex || String(ex[k] || '').toUpperCase() !== v).map(([k, v]) => `${k}: ${ex && ex[k]} ≠ ${v}`);
  dit(!!ex && !ecarts.length, `${nom} : page, carte, surface 2, filet, encre, gris, plein = v4`, ecarts.join(' · '));
}

// ── V2. Les formes v4, dans la feuille posée en dernier ─────────────────────────
console.log('\nV2. Les formes v4 dans la feuille posée en dernier (CSS_COULEURS_APP)');
const C = sans((U && U.CSS_COULEURS_APP) || '');
const regle = (selRe, declRe) => { for (const m of C.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (selRe.test(m[1]) && declRe.every((d) => d.test(m[2]))) return true; return false; };
dit(regle(/\.vu-btn\.vu-plein/, [/background:\s*var\(--n-plein\)\s*!important/, /background-image:\s*none/, /box-shadow:\s*none/, /border-radius:\s*12px/]), 'le plein : var(--n-plein), plat (sans dégradé ni ombre), rayon 12 (21 déc. : plus de capsule)');
dit(regle(/^\s*\.vu-plein\s*$/, [/min-height:\s*54px/]), 'le plein : 54 de haut');
dit(regle(/\.vu-aa-l/, [/border:\s*0\s*!important/, /border-radius:\s*22px/, /box-shadow:\s*none/]), 'les listes : rayon 22, sans bordure ni ombre');
dit(regle(/\.plaque/, [/background:\s*var\(--n-carte-2\)/, /background-image:\s*none/, /box-shadow:\s*none/]), 'la plaque N° : plate, sur la surface 2');
dit(regle(/aria-selected="true"\]/, [/background-color:\s*color-mix\(in srgb, var\(--n-encre\) 12%, transparent\)/, /background-image:\s*radial-gradient\(/, /color:\s*var\(--n-encre\)/]), 'le filtre choisi : la tuile éclaircie + une diode (21 déc. : jamais un aplat blanc)');
dit(regle(/\.vu-coque/, [/border:\s*0/, /border-radius:\s*22px/]), 'le panneau flottant : rayon 22, sans bordure');

// ── V3. Les anciennes couleurs ──────────────────────────────────────────────────
console.log('\nV3. Les anciennes couleurs ne sont plus écrites');
const ARDOISE = ['#22262B', '#2E3339', '#383E45', '#474E56', '#3B4148', '#F1F4F2', '#A8B1AC'];
const AUTRES = ['#1C1C20', '#2A2A2F', '#3D7BFF', '#0F6B4C', '#203B43', '#D97706', '#2A2D34', '#3D4B5B'];
const SURFACES = { 'vrm-ui.js': ARDOISE, 'vrm-action.js': ARDOISE.concat(AUTRES), 'tiers.html': ARDOISE.concat(AUTRES), 'tiers-parcours.js': ARDOISE.concat(AUTRES),
  'vrm-depot-aussi.js': ARDOISE.concat(AUTRES), 'vrm-appris.js': ARDOISE.concat(AUTRES), 'ebay-etiquette.js': ARDOISE.concat(AUTRES), 'content.js': ARDOISE.concat(AUTRES),
  'vrm-dressing.js': ARDOISE.concat(AUTRES), 'vc-depot.js': ['#3D7BFF'] };
for (const [f, L] of Object.entries(SURFACES)) {
  const t = sans(lire(f)).toUpperCase();
  const vus = L.filter((c) => t.includes(c));
  dit(!!t && !vus.length, `${f} : aucune ancienne couleur`, vus.join(' · '));
}

// ── V4. popup.html et tiers.html ────────────────────────────────────────────────
console.log('\nV4. La fenêtre de l’icône et la page « autre outil »');
const P = sans(lire('popup.html')), TI = sans(lire('tiers.html'));
dit(/\.plein, \.contour \{ min-height: 54px; border-radius: 12px;/.test(P) && /\.groupe, \.maj, #parcours-favoris \{ border: 0; border-radius: 22px; box-shadow: none; \}/.test(P), 'popup.html : plein et touches 54 à rayon 12 (23 déc. : plus de capsule, comme le panneau), groupes rayon 22 sans bordure');
dit(/--fond: #0B0B0D; --carte: #17171A; --encre: #F5F5F7/.test(TI) && /\.carte \{ border: 0; border-radius: 22px;/.test(TI), 'tiers.html : page #0B0B0D, carte #17171A rayon 22 sans bordure');

// ── V5. Contraste ───────────────────────────────────────────────────────────────
console.log('\nV5. Contraste ≥ 4,5:1');
const lum = (h) => { const n = String(h).replace('#', ''); return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
for (const [nom, ex] of [['sombre', U && U.APP_SOMBRE], ['clair', U && U.APP_CLAIR]]) {
  if (!ex) { dit(false, `${nom} : jetons lus`); continue; }
  const paires = [['n-encre', 'n-fond'], ['n-encre', 'n-carte'], ['n-encre', 'n-carte-2'], ['n-encre-2', 'n-fond'], ['n-encre-2', 'n-carte'], ['n-sur-plein', 'n-plein']];
  const bas = paires.map(([t, f]) => [t, f, ratio(ex[t], ex[f])]).filter((x) => !(x[2] >= 4.5)).map(([t, f, r]) => `${t} sur ${f} : ${r.toFixed(2)}`);
  dit(!bas.length, `${nom} : ${paires.length} paires texte/fond ≥ 4,5:1`, bas.join(' · '));
}

console.log(ko ? `\n❌ audit-extension-v4 : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-extension-v4 : ${ok} vert(s), 0 rouge(s)`);
process.exit(ko ? 1 : 0);
