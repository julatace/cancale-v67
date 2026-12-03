// ═══════════════════════════════════════════════════════════════════════════
// AUDIT DU STYLE DES ICÔNES   —   node scripts/audit-icones-style.cjs [--mutation]
// ═══════════════════════════════════════════════════════════════════════════
// 1er déc. 2026, Julien (capture de Paramètres à l'ordinateur, mode sombre) : « Regarde les icônes, elles sont
// atroces, c'est moche. » Mesuré : un médaillon teinté PAR FAMILLE (bleu-gris, sarcelle, vert, bleu-ardoise…), une
// rangée « Automatisations » sans tuile au milieu de rangées avec, des tuiles à l'accent à 14 % ou à la couleur du
// danger ailleurs, un logo Discord blanc (invisible sur clair), une icône « Apparence » à moitié pleine.
// La règle (docs/design/NATIF-composants.md § Icônes) et ce que cet audit tient :
//   I1  `Icon` : trait 1,75 à 2, bouts et coins ronds ; AUCUNE entrée d'ICON_PATHS n'a d'aplat (`fill=` autre que none).
//   I2  aucune tuile d'icône en couleur vive (bleu, vert, violet, orange…) hors état ACTIF — feuilles CSS : toute règle
//       qui vise une tuile (`[data-pm-cat]`, `*-ic`, `*-icone`, `.vrm-ic-tuile`, médaillon…) ; JSX : une pastille en
//       style en ligne teintée à l'accent, au danger, à l'ambre ou d'une couleur vive autour d'une `<Icon>`.
//   I3  la tuile neutre a ses jetons (clair ET sombre), neutres, et l'icône s'y lit (WCAG 1.4.11 : ≥ 3:1).
//   I4  toutes les rangées d'une même liste ont une tuile, ou aucune : chaque pastille d'une rangée de catégorie
//       (`vrm-pm-cat-ic`, `v2-pm-ic`) porte `data-pm-cat` (la tuile) ; aucune feuille ne cache la tuile des rangées
//       d'une catégorie (`.vrm-pm-cat … .vrm-set-ic { display: none }`) alors que Google, Discord, Apple en ont une.
//   I5  les logos tiers sont les officiels : le « G » de Google a son bleu (#4285F4), Discord n'est pas blanc fixe.
//   (3 déc., icones-minimales — Julien : « les logos sont parfois pas ouf », « simple, minimaliste et beau ») UNE famille :
//   I1  le trait est 1,5 (il était 1,75 à 2) ;
//   I6  une seule source : les tracés recopiés hors d'App.jsx (src/composants/icones.jsx, le « + » de IconePlus.jsx) sont
//       ceux d'ICON_PATHS, au même trait ; les <svg> d'icône écrits à la main prennent le trait 1,5 par src/natif/icones.css ;
//       aucune entrée d'ICON_PATHS ne pose son propre `strokeWidth` ;
//   I7  le logo VRM est le mot en vecteur (`MotVrm`, currentColor) — plus l'image 192 px sur carré bleu nuit — et les
//       marques des sites (src/natif/logo-site.css) sont monochromes (aucune sarcelle, orange ni dégradé eBay).
// `--mutation` : réaffaiblit chaque règle sur une copie du texte et exige le rouge (CLAUDE.md §6.1).
'use strict';
require('./_source-app.cjs').brancher();
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..');
const lire = (r) => fs.readFileSync(path.join(RACINE, r), 'utf8');

// ── outils de couleur ───────────────────────────────────────────────────────
const hexRgb = (h) => { h = h.replace('#', ''); if (h.length === 3 || h.length === 4) h = h.slice(0, 3).split('').map((c) => c + c).join(''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const couleursDe = (txt) => [...txt.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => hexRgb(m[0]))
  .concat([...txt.matchAll(/rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/g)].map((m) => [+m[1], +m[2], +m[3]]));
// « Vive » : saturée ET pas presque grise (le gris-ardoise #3D4B5B, saturation .33, compte : il était le médaillon bleu-gris).
const vive = ([r, g, b]) => { const M = Math.max(r, g, b), m = Math.min(r, g, b); return M - m >= 24 && (M - m) / Math.max(M, 1) > 0.2; };
const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const sansCommentairesCss = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '');

// ── les sources ─────────────────────────────────────────────────────────────
function sources() {
  // Tout src/ (sans git : l'audit se lance aussi dans un arbre extrait par `git archive`, §6.1).
  const tous = []; const marcher = (d) => { for (const e of fs.readdirSync(path.join(RACINE, d), { withFileTypes: true })) { const r = d + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'node_modules') marcher(r); } else tous.push(r); } };
  marcher('src');
  const fichiers = (ext) => tous.filter((f) => f.endsWith(ext)).sort();
  const css = {}; for (const f of fichiers('.css')) css[f] = lire(f);
  const jsx = {}; for (const f of fichiers('.jsx')) jsx[f] = fs.readFileSync(path.join(RACINE, f)).toString('utf8');   // brut : sans les écrans recollés dans App.jsx
  return { app: lire('src/App.jsx'), reglages: lire('src/ecrans/Reglages.jsx'), jetons: lire('src/natif/jetons.css'), css, jsx,
    composants: lire('src/composants/icones.jsx'), plus: lire('src/plateformes/IconePlus.jsx') };
}

// Une tuile : le sélecteur vise une pastille d'icône. Actif : il nomme un état actif (la seule place de l'accent).
const TUILE = /(\[data-pm-cat|\.vrm-ic-tuile|\.vrm-set-ic\b|-ic\b|-icone\b|-ico\b|medaillon|pastille-ic|icon-tile)/;
const ACTIF = /(aria-current|aria-pressed="true"|aria-selected="true"|\.is-actif|\.is-on\b|:checked)/;

function verifier(S) {
  const res = [];
  const dit = (ok, cle, quoi, det) => res.push({ ok: !!ok, cle, quoi, det });

  // I1 — Icon et ICON_PATHS
  const comp = /const Icon = \(\{ name, size = 24, style \}\) => \{[\s\S]*?\n\};/.exec(S.app);
  const trait = comp && /strokeWidth="([\d.]+)"/.exec(comp[0]);
  dit(trait && +trait[1] === 1.5, 'I1', `\`Icon\` : trait 1,5 (${trait ? trait[1] : 'absent'})`);
  dit(comp && /strokeLinecap="round"/.test(comp[0]) && /strokeLinejoin="round"/.test(comp[0]) && /fill="none"/.test(comp[0]), 'I1', '`Icon` : bouts et coins ronds, aucun aplat par défaut');
  const bloc = /const ICON_PATHS = \{([\s\S]*?)\n\};/.exec(S.app);
  const pleines = bloc ? [...bloc[1].matchAll(/^\s{2}([A-Za-z][\w]*)\s*:\s*<>(.*)$/gm)].filter((m) => /\bfill=(?!"none")/.test(m[2])).map((m) => m[1]) : ['ICON_PATHS absent'];
  dit(!pleines.length, 'I1', 'aucune icône d\'ICON_PATHS n\'est pleine (toutes au trait)', pleines.join(', '));

  // I2 — CSS : aucune tuile vive hors état actif
  const vivesCss = [];
  for (const [f, t] of Object.entries(S.css)) {
    for (const m of sansCommentairesCss(t).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const sel = m[1].trim(); if (!TUILE.test(sel)) continue;
      // Une liste de sélecteurs : on garde ceux qui visent une tuile ET ne nomment pas un état actif.
      const parts = sel.split(/,(?![^(]*\))/).map((x) => x.trim()).filter((x) => { const sansNon = x.replace(/:not\([^)]*\)/g, ''); return TUILE.test(sansNon) && !ACTIF.test(x); });
      if (!parts.length) continue;
      const corps = m[2].replace(/(^|;)\s*color\s*:[^;]*/g, '$1').replace(/(^|;)\s*(border(-[a-z]+)?|outline|box-shadow)\s*:[^;]*/g, '$1');
      const v = couleursDe(corps).filter(vive);
      if (v.length) vivesCss.push(`${f} :: ${parts[0].replace(/(:root)+/g, ':root').slice(0, 90)} :: rgb(${v[0].join(',')})`);
    }
  }
  dit(!vivesCss.length, 'I2', 'aucune tuile d\'icône en couleur vive dans les feuilles (hors état actif)', vivesCss.slice(0, 6).join(' ¦ '));
  // I2 — JSX : une pastille teintée autour d'une icône
  const vivesJsx = [];
  for (const [f, t] of Object.entries(S.jsx)) {
    for (const m of t.matchAll(/<span\b[^>]*?style=\{\{((?:[^{}]|\$\{[^}]*\})*?\bbackground\s*:(?:[^{}]|\$\{[^}]*\})*?)\}\}[^>]*>\s*(?:<Icon\b|<BrandMark\b|\{icone)/g)) {
      const bg = (/\bbackground\s*:\s*((?:\$\{[^}]*\}|[^,{}])*)/.exec(m[1]) || [])[1] || '';
      const teinte = /C\.(accent|danger|warn|blue|green|ok|purple|violet|orange)\b/.test(bg) || couleursDe(bg.replace(/`/g, '')).some(vive);
      if (teinte) vivesJsx.push(`${f}:${t.slice(0, m.index).split('\n').length} :: ${bg.trim().slice(0, 50)}`);
    }
  }
  dit(!vivesJsx.length, 'I2', 'aucune pastille d\'icône teintée (accent, danger, ambre, couleur vive) en style en ligne', vivesJsx.slice(0, 6).join(' ¦ '));

  // I3 — les jetons de la tuile, clair et sombre
  const J = sansCommentairesCss(S.jetons);
  const val = (re) => [...J.matchAll(re)].map((m) => m[1]);
  const tuiles = val(/--n-ic-tuile:\s*(#[0-9a-fA-F]{3,8})/g), encres = val(/--n-ic-encre:\s*(#[0-9a-fA-F]{3,8})/g);
  dit(tuiles.length >= 2 && encres.length >= 2, 'I3', `la tuile neutre a ses jetons clair ET sombre (${tuiles.length} tuiles, ${encres.length} encres)`);
  const paires = tuiles.map((t, i) => [t, encres[i]]).filter((p) => p[1]);
  dit(paires.length >= 2 && paires.every(([t]) => !vive(hexRgb(t))), 'I3', 'la tuile est neutre (aucune teinte)', tuiles.join(' '));
  const cs = paires.map(([t, e]) => contraste(hexRgb(t), hexRgb(e)));
  dit(cs.length >= 2 && cs.every((c) => c >= 3), 'I3', `l'icône se lit sur sa tuile, ≥ 3:1 (${cs.map((c) => c.toFixed(1)).join(' / ')})`);

  // I4 — une liste : une tuile partout ou nulle part
  const sansTuile = [...S.reglages.matchAll(/<span\s+className="(vrm-pm-cat-ic|v2-pm-ic)"([^>]*)>/g)].filter((m) => !/data-pm-cat=/.test(m[2])).map((m) => `${m[1]} l.${S.reglages.slice(0, m.index).split('\n').length}`);
  dit(!sansTuile.length, 'I4', 'chaque rangée de catégorie porte sa tuile (data-pm-cat), « Automatisations » comprise', sansTuile.join(', '));
  const cachees = [];
  for (const [f, t] of Object.entries(S.css)) for (const m of sansCommentairesCss(t).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (/\.vrm-pm-cat\b[^,{]*\.vrm-set-ic/.test(m[1]) && /display\s*:\s*none/.test(m[2])) cachees.push(f);
  }
  dit(!cachees.length, 'I4', 'aucune feuille ne cache la tuile des rangées d\'une catégorie (Google, Discord, Apple en ont une)', cachees.join(', '));

  // I5 — logos officiels
  const bm = /const BrandMark = \(\{ id \}\) =>[\s\S]*?\n\);/.exec(S.app);
  dit(bm && /fill="#4285F4"/.test(bm[0]) && /fill="#34A853"/.test(bm[0]) && /fill="#FBBC05"/.test(bm[0]) && /fill="#EA4335"/.test(bm[0]), 'I5', 'le « G » de Google a ses quatre couleurs officielles');
  dit(bm && /data-marque="discord"/.test(bm[0]) && !/viewBox="0 0 24 24" fill="#F4F4F5"/.test(bm[0]), 'I5', 'Discord : la version monochrome officielle à l\'encre courante (jamais blanc fixe, invisible sur clair)');

  // I6 — une seule source, un seul trait
  const entrees = {}; if (bloc) for (const m of bloc[1].matchAll(/^\s{2}([A-Za-z][\w]*)\s*:\s*<>(.*)<\/>,?\s*$/gm)) entrees[m[1]] = m[2];
  const copies = [...S.composants.matchAll(/^\s{2}([A-Za-z][\w]*)\s*:\s*<>(.*)<\/>,?\s*$/gm)];
  const divergentes = copies.filter((m) => entrees[m[1]] !== m[2]).map((m) => m[1]);
  dit(copies.length >= 3 && !divergentes.length, 'I6', `src/composants/icones.jsx recopie ICON_PATHS à l'identique (${copies.length} tracés)`, divergentes.join(', '));
  dit(/trait = 1\.5\b/.test(S.composants), 'I6', '`IconeComposant` : trait 1,5 par défaut');
  const plusD = (/<path d="M5 12h14"\/><path d="M12 5v14"\/>/.test(S.plus)) && entrees.plus === '<path d="M5 12h14"/><path d="M12 5v14"/>';
  dit(plusD && /strokeWidth="1\.5"/.test(S.plus), 'I6', 'le « + » des barres (IconePlus) est `plus` d\'ICON_PATHS, trait 1,5');
  const propres = Object.entries(entrees).filter(([, d]) => /strokeWidth|stroke-width/.test(d)).map(([n]) => n);
  dit(!propres.length, 'I6', 'aucune entrée d\'ICON_PATHS ne pose son propre trait', propres.join(', '));
  const cssIc = sansCommentairesCss(S.css['src/natif/icones.css'] || '');
  dit(/svg\[viewBox="0 0 24 24"\]\[stroke="currentColor"\][^{]*\{[^}]*stroke-width:\s*1\.5/.test(cssIc) && /import '\.\/icones\.css'/.test(S.jsx['src/natif/icones.jsx'] || ''), 'I6', 'les <svg> d\'icône écrits à la main prennent le trait 1,5 (src/natif/icones.css, chargée)');

  // I7 — le mot VRM en vecteur, les marques des sites monochromes
  const logo = /function VrmLogo\([^)]*\) \{[\s\S]*?\n\}/.exec(S.app);
  dit(logo && /<MotVrm\b/.test(logo[0]) && !/\.png/.test(logo[0]) && /const VRM_MOT = \{/.test(S.app), 'I7', '`VrmLogo` dessine le mot VRM en vecteur (aucune image)');
  // Mesuré au banc (3 déc.) : posé d'abord sous la classe `vrm-mot`, déjà prise par le glossaire (padding 12 px haut et bas,
  // boîte de contenu à 0 de haut) — le mot ne se dessinait pas, sans aucune erreur.
  const motFn = /function MotVrm\([^)]*\) \{[\s\S]*?\n\}/.exec(S.app);
  const classeMot = motFn && (/className=\{'([\w-]+)'/.exec(motFn[0]) || [])[1];
  const prise = classeMot && Object.entries(S.css).some(([, t]) => new RegExp('\\.' + classeMot + '(?![\\w-])').test(sansCommentairesCss(t)));
  dit(classeMot && !prise, 'I7', `le mot VRM porte une classe qu'aucune feuille ne vise (${classeMot})`);
  const ls = sansCommentairesCss(S.css['src/natif/logo-site.css'] || '');
  const couleursLs = couleursDe(ls).filter(vive);
  dit(ls && !couleursLs.length && !/gradient/.test(ls), 'I7', 'les marques des sites sont monochromes (logo-site.css)', couleursLs.map((c) => c.join(',')).join(' '));
  return res;
}

const S = sources();
const res = verifier(S);
let ko = 0;
for (const r of res) { if (!r.ok) ko++; console.log(`${r.ok ? '✅' : '❌'} ${r.cle} ${r.quoi}${!r.ok && r.det ? ' — ' + r.det : ''}`); }

if (process.argv.includes('--mutation')) {
  console.log('\n— mutations (chacune doit rendre rouge) —');
  const copie = () => ({ ...S, css: { ...S.css }, jsx: { ...S.jsx } });
  const M = [
    ['I1', 'trait 1,75', (s) => { s.app = s.app.replace('strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-icone', 'strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-icone'); }],
    ['I6', 'une copie qui diverge', (s) => { s.composants = s.composants.replace(/(\n  search: <>)/, '$1<circle cx="11" cy="11" r="7"/>'); }],
    ['I6', 'le « + » au trait 1,75', (s) => { s.plus = s.plus.replace('strokeWidth="1.5"', 'strokeWidth="1.75"'); }],
    ['I6', 'une entrée à son propre trait', (s) => { s.app = s.app.replace(/(\n  menu: <>)<line /, '$1<line strokeWidth="2" '); }],
    ['I6', 'la feuille du trait retirée', (s) => { s.css['src/natif/icones.css'] = ''; }],
    ['I7', 'le logo redevenu une image', (s) => { s.app = s.app.replace(/(function VrmLogo\([^)]*\) \{\n  return )<MotVrm/, '$1<img src="/vrm-logo-v5-192.png"/>||<Mot'); }],
    ['I7', 'la classe du glossaire', (s) => { s.app = s.app.replace("className={'vrm-mot-vrm'", "className={'vrm-mot'"); }],
    ['I7', 'Leboncoin en orange', (s) => { s.css['src/natif/logo-site.css'] += '\n.n-logo-site[data-site="leboncoin"] { background: #EC5A13; }'; }],
    ['I1', 'une icône pleine', (s) => { s.app = s.app.replace(/(\n  contraste: <>)/, '$1<circle cx="12" cy="12" r="3" fill="currentColor"/>'); }],
    ['I2', 'un médaillon sarcelle (CSS)', (s) => { s.css['src/natif/ecrans/parametres-visuel.css'] += '\nbody [data-pm-cat="ventes"] { --pm-m1: #2C8A8B; }'; }],
    ['I2', 'une pastille vert vif (CSS)', (s) => { s.css['src/natif/ecrans/parametres-visuel.css'] += '\n.vrm-x-ic { background: #2E9466; }'; }],
    ['I2', 'une pastille à l\'accent (JSX)', (s) => { s.jsx['src/ecrans/Compta.jsx'] += "\n<span style={{ background: `${C.accent}14` }}><Icon name=\"chart\"/></span>"; }],
    ['I3', 'une tuile bleue', (s) => { s.jetons = s.jetons.replace('--n-ic-tuile: #E8E8EA;', '--n-ic-tuile: #0068D6;'); }],
    ['I3', 'une icône illisible', (s) => { s.jetons = s.jetons.replace('--n-ic-encre: #111111;', '--n-ic-encre: #D0D0D2;'); }],
    ['I4', '« Automatisations » sans tuile', (s) => { s.reglages = s.reglages.replace(' data-pm-cat="automatisations"><Icon name="spark" size={17}/>', '><Icon name="spark" size={17}/>'); }],
    ['I4', 'tuiles des rangées cachées', (s) => { s.css['src/design/verre-ecrans.css'] += '\nbody .vrm-pm .vrm-pm-cat .vrm-set-ic { display: none !important; }'; }],
    ['I5', 'le G de Google gris', (s) => { s.app = s.app.replace('fill="#4285F4"', 'fill="#B5BDCA"'); }],
    ['I5', 'Discord blanc', (s) => { s.app = s.app.replace('viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{flexShrink:0}} data-marque="discord"', 'viewBox="0 0 24 24" fill="#F4F4F5" aria-hidden="true" style={{flexShrink:0}}'); }],
  ];
  for (const [cle, nom, f] of M) {
    const s = copie(); f(s);
    const rouge = verifier(s).some((r) => r.cle === cle && !r.ok);
    if (!rouge) ko++;
    console.log(`${rouge ? '✅' : '❌'} mutation ${cle} « ${nom} » ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`);
  }
}
console.log(`\n${ko ? '❌' : '✅'} audit-icones-style : ${ko} contrôle(s) non conforme(s).`);
process.exit(ko ? 1 : 0);
