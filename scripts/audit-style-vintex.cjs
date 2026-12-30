// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE STYLE « COMME VINTEX » TIENT (décision de Julien du 21 nov. 2026 ;
//  contrat docs/design/NATIF.md §1 ; récit docs/passation/2026-11-21-style-vintex.md).
//   S1 plus AUCUN bleu vif écrit dans l'app (src/, public/, index.html : CSS, JS, JSX,
//      styles en ligne compris) : teinte 195°–250°, saturation ≥ 55 %, luminosité 30–72 %
//      (#0068D6, #0071E3, #0A84FF, #409CFF… et leurs rgb()). Permis : les LOGOS de marque
//      (fichiers nommés dans MARQUES_FICHIERS, ou une ligne marquée `logo-marque`) ;
//   S2 les jetons : l'accent est le VERT SAPIN #0F6B4C (nuit #3FD49A), le bouton plein est à
//      l'ENCRE (`--n-plein` = `--n-encre`), le fond #F1F3F6 / #0F0F11, les cartes #FFFFFF / #18181B,
//      les contours #E4E4E7, et aucun jeton `--n-*` n'est bleu ni violet ;
//   S3 l'onglet actif de la barre du bas porte l'accent sur son voile (`--n-teinte`), pas le rose
//      de la maquette (trop proche du rouge réservé au doublon) ;
//   S4 plus AUCUN texte en capitales : `text-transform: uppercase` (CSS) / `textTransform:'uppercase'`
//      (JSX) / `text-transform:uppercase` dans une chaîne HTML — sauf la PLAQUE du N° et le champ où
//      l'on tape un N° (sélecteur qui dit `plaque` ou `vrm-inv-champ`) ;
//   S5 pas de violet : `scripts/audit-violet.cjs` passe ; pas de rouge hors doublon de N° :
//      `scripts/audit-rouge-doublon.cjs` passe (lancés d'ici, leur verdict est le nôtre) ;
//   S6 (28 nov., « pas d'orange » du 23 nov., redemandé le 28 : « fais tout le reste parfaitement ») plus AUCUN
//      orange ni ambre écrit dans l'app (src/ : CSS, JS, JSX, styles en ligne compris) : teinte 18°–50°, saturation
//      ≥ 55 %, luminosité 20–97 % (#B25000, #FF9F0A, #FFB340, #FFF4E5, rgba(255,159,10,.14)…). Un geste à faire = le
//      gras + le jeton `--n-ambre` (l'ardoise/l'encre le jour, l'encre claire la nuit). Permis : les LOGOS de marque
//      (MARQUES_FICHIERS, une ligne `logo-marque`), la couleur d'un OBJET (bois d'un meuble, carton, la teinte qu'il
//      choisit : fichiers OBJETS_FICHIERS, une ligne `couleur-objet`, ou entre `couleur-objet:debut` et `couleur-objet:fin`),
//      et un sélecteur `[style*="…"]` (il ne colore rien : il reconnaît un style en ligne pour le recouvrir).
//  On juge la RÈGLE (teinte calculée), pas l'orthographe ; les commentaires ne jugent rien.
//  `--mutation` remet un bleu, un jeton bleu, un plein bleu, un onglet rose, un titre en capitales :
//  chacun DOIT rougir.
//    node scripts/audit-style-vintex.cjs [--mutation]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const RACINE = path.join(__dirname, '..');

const MARQUES_FICHIERS = new Set([
  'src/transporteursVisuels.js',   // logos des transporteurs (Chronopost bleu, GLS…)
  'src/natif/logo-site.css',       // logos des sites (eBay : rouge, bleu, jaune, vert)
  'src/visuelsReseaux.js',         // les teintes qu'IL choisit pour ses visuels de réseaux sociaux (pas la palette de l'app)
  'src/Room3D.jsx',                // décor de la pièce 3D (jeans, cartons) — pas l'interface
]);
// (28 nov., S6) Les fichiers dont les couleurs sont celles d'un OBJET, pas de l'interface : la détection de la couleur d'une
// paire sur sa photo (« orange » est une couleur de chaussure), le bois des meubles du stock, ses visuels de réseaux.
const OBJETS_FICHIERS = new Set(['src/couleurPhoto.js', 'src/stockV2/meubles.css', 'src/visuelsReseaux.js', 'src/Room3D.jsx', 'src/natif/logo-site.css', 'src/transporteursVisuels.js']);
const estOrange = (rgb) => { const { h, s, l } = hsl(rgb); return h >= 18 && h <= 50 && s >= 0.55 && l >= 0.2 && l <= 0.97; };
// Les couleurs de MARQUE écrites hors de ces fichiers (un logo posé dans un écran) : Discord (#5865F2, « blurple »).
// (1er déc., icônes) + le bleu du « G » de Google (#4285F4) : un logo tiers garde ses couleurs officielles (NATIF-composants § Icônes).
const MARQUES_COULEURS = new Set(['#5865f2', '#4285f4']);
const hex6 = (h) => { h = h.replace('#', ''); if (h.length === 3 || h.length === 4) h = h.slice(0, 3).split('').map((c) => c + c).join(''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); if (mx === r) h = (g - b) / d + (g < b ? 6 : 0); else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; } return { h, s, l }; };
// (5 déc., « passe en ardoise ») un vert : teinte 85°–175°, saturé — l'accent de la nuit n'en est plus un.
const estVert = (rgb) => { const { h, s, l } = hsl(rgb); return h >= 85 && h < 175 && s >= 0.3 && l > 0.12 && l < 0.95; };
const couleurDe = (v) => { if (!v) return null; const m = /#([0-9a-fA-F]{6})\b/.exec(v) || null; if (m) return hex6(m[1]); const r = /rgba?\(\s*(\d+)\s*[, ]\s*(\d+)\s*[, ]\s*(\d+)/.exec(v); return r ? [+r[1], +r[2], +r[3]] : null; };
const estBleuVif = (rgb) => { const { h, s, l } = hsl(rgb); return h >= 195 && h <= 250 && s >= 0.55 && l >= 0.3 && l <= 0.72; };
const estViolet = (rgb) => { const { h, s, l } = hsl(rgb); return h > 255 && h <= 320 && s >= 0.25 && l >= 0.12 && l <= 0.92; };
const COULEUR = /#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])|rgba?\(\s*(\d+)\s*[, ]\s*(\d+)\s*[, ]\s*(\d+)/g;

function fichiers(d, o = []) {
  if (!fs.existsSync(d)) return o;
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) { if (f !== 'node_modules' && f !== 'brands') fichiers(p, o); }
    else if (/\.(jsx?|mjs|css|html)$/.test(f)) o.push(p);
  }
  return o;
}
const blanc = (m) => m.replace(/[^\n]/g, ' ');
// Les commentaires ne jugent rien. En JS, seulement les commentaires SÛRS (comme audit-rouge-doublon).
const sansCommentaires = (t, css) => css ? t.replace(/\/\*[\s\S]*?\*\//g, blanc)
  : t.replace(/\{\/\*[\s\S]*?\*\/\}/g, blanc).replace(/^[ \t]*(\/\/|\/\*|\*)[^\n]*/gm, blanc).replace(/(^|[;,{}()\s])\/\/ [^\n]*/g, (m, a) => a + blanc(m.slice(a.length)));
const PERMIS_CAPITALES = /plaque|vrm-inv-champ/i;

function juger(depot = {}, { sousAudits = true } = {}) {
  const rouges = [];
  const dit = (c, m, d) => { if (!c) rouges.push(m + (d ? ' — ' + String(d).slice(0, 300) : '')); return c; };
  const lire = (rel) => depot[rel] != null ? depot[rel] : fs.readFileSync(path.join(RACINE, rel), 'utf8');
  const tous = [...fichiers(path.join(RACINE, 'src')), ...fichiers(path.join(RACINE, 'public')), path.join(RACINE, 'index.html')]
    .map((p) => path.relative(RACINE, p).split(path.sep).join('/'));
  for (const rel of Object.keys(depot)) if (!tous.includes(rel)) tous.push(rel);
  let vus = 0;
  for (const rel of tous) {
    const css = rel.endsWith('.css');
    const brut = lire(rel);
    const net = rel.endsWith('.html') ? brut.replace(/<!--[\s\S]*?-->/g, blanc) : sansCommentaires(brut, css);
    const lignes = net.split('\n');
    const lignesBrutes = brut.split('\n');
    vus++;
    // S6 — les zones « couleur-objet:debut » … « couleur-objet:fin » (lues sur le texte BRUT : le marqueur est un commentaire).
    const objet = new Set(); { let dedans = false; lignesBrutes.forEach((l, i) => { if (/couleur-objet:debut/.test(l)) dedans = true; if (dedans || /couleur-objet|logo-marque/.test(l)) objet.add(i); if (/couleur-objet:fin/.test(l)) dedans = false; }); }
    lignes.forEach((l, i) => {
      // S1 — un bleu vif.
      if (!MARQUES_FICHIERS.has(rel) && !/logo-marque/.test(lignesBrutes[i] || '')) {
        COULEUR.lastIndex = 0; let m;
        while ((m = COULEUR.exec(l))) {
          const rgb = m[1] ? hex6(m[1]) : [+m[2], +m[3], +m[4]];
          if (rgb.some((x) => x > 255)) continue;
          if (m[1] && MARQUES_COULEURS.has(('#' + rgb.map((x) => x.toString(16).padStart(2, '0')).join('')))) continue;
          if (estBleuVif(rgb)) dit(false, `S1 ${rel}:${i + 1} un bleu vif (${m[0]}) — l'accent est le vert sapin, le bleu est retiré`, l.trim().slice(0, 140));
        }
      }
      // S6 — un orange / ambre (hors logos, objets, et sélecteurs `[style*="…"]`).
      if (!MARQUES_FICHIERS.has(rel) && !OBJETS_FICHIERS.has(rel) && !objet.has(i)) {
        const ls = l.replace(/\[style\*?\^?\$?="[^"]*"\]/g, (m) => ' '.repeat(m.length));
        COULEUR.lastIndex = 0; let m;
        while ((m = COULEUR.exec(ls))) {
          const rgb = m[1] ? hex6(m[1]) : [+m[2], +m[3], +m[4]];
          if (rgb.some((x) => x > 255 || Number.isNaN(x))) continue;
          if (estOrange(rgb)) dit(false, `S6 ${rel}:${i + 1} un orange / ambre (${m[0]}) — plus d'orange (23 nov.) : un geste à faire = le gras + var(--n-ambre)`, l.trim().slice(0, 140));
        }
      }
      // S4 — un texte en capitales (JSX, chaîne HTML).
      if (!css && (/textTransform\s*:\s*['"`]uppercase/.test(l) || /text-transform\s*:\s*uppercase/i.test(l.replace(/\[style\*="[^"]*"\]/g, '')))) {
        dit(PERMIS_CAPITALES.test(l), `S4 ${rel}:${i + 1} un texte en capitales — les titres s'écrivent en minuscules (sauf la plaque du N°)`, l.trim().slice(0, 140));
      }
    });
    // S4 — CSS : bloc par bloc (le sélecteur dit si c'est la plaque du N°).
    if (css) {
      const re = /([^{}]*)\{([^{}]*)\}/g; let b;
      while ((b = re.exec(net))) {
        if (!/text-transform\s*:\s*uppercase/i.test(b[2])) continue;
        const sel = b[1].trim().split('\n').pop();
        dit(PERMIS_CAPITALES.test(sel), `S4 ${rel} « ${sel.slice(0, 80)} » en capitales — les titres s'écrivent en minuscules (sauf la plaque du N°)`);
      }
    }
  }
  dit(vus > 300, `S1 assez de fichiers lus (${vus})`);

  // S2 — les jetons.
  const jet = sansCommentaires(lire('src/natif/jetons.css'), true);
  const iSombre = jet.indexOf(':root[data-theme="dark"]');
  dit(iSombre > 0, 'S2 src/natif/jetons.css a un bloc sombre');
  const blocClair = jet.slice(0, iSombre), blocSombre = jet.slice(iSombre);
  const val = (bloc, nom) => { const m = new RegExp('--n-' + nom + '\\s*:\\s*([^;]+);').exec(bloc); return m ? m[1].trim().toLowerCase() : null; };
  const attendus = [
    [blocClair, 'clair', { accent: '#0d6a6b', fond: '#ffffff', carte: '#f3f3f3', bord: '#d6d6d6' }],   // (26 nov., Julien : « 14 en sombre, 15 en clair ») clair = monochrome   // (25 nov., Julien : « gris moyen c'est d'accord ») ; avant (23 nov.) gris clair #dfe1e5, accent ardoise #3d4b5b
    [blocSombre, 'sombre', { accent: '#7cc9ce', fond: '#22262b', carte: '#2e3339', 'sur-plein': '#0e0f11' }],   // (30 déc., planche approuvée par Julien) l'accent est le TEAL #0D6A6B / #7CC9CE   // (5 déc., Julien : « passe en ardoise ») sombre = graphite et ARDOISE   // (26 nov.) graphite et vert   // (23 nov., Julien) la nuit = le gris de vrm.center
  ];
  for (const [bloc, nom, att] of attendus) {
    for (const [k, v] of Object.entries(att)) dit(val(bloc, k) === v, `S2 --n-${k} (${nom}) vaut ${v}`, val(bloc, k));
    // (23 nov.) Le plein : à l'ARDOISE (l'accent) en clair — plus jamais un aplat noir ; à l'encre la nuit.
    if (nom === 'clair') dit(val(bloc, 'plein') === val(bloc, 'accent'), `S2 le bouton plein (${nom}) est à l'ardoise (--n-plein = --n-accent, jamais noir)`, `${val(bloc, 'plein')} / ${val(bloc, 'accent')}`);
    else dit(val(bloc, 'plein') === val(bloc, 'accent'), `S2 le bouton plein (${nom}) est à l'accent ardoise (--n-plein = --n-accent, 5 déc.)`, `${val(bloc, 'plein')} / ${val(bloc, 'accent')}`);
    // (5 déc., « passe en ardoise ») l'ACCENT n'est jamais vert, ni le jour ni la nuit : accent, plein, teinte. Le vert reste aux
    // jetons --n-vert* (fait / prêt / en ligne) et à l'écart positif (--n-heros-hausse, --n-graphe-ligne), qui ne sont pas l'accent.
    for (const k of ['accent', 'plein', 'teinte']) { const c = couleurDe(val(bloc, k)); dit(!!c && !estVert(c), `S2 --n-${k} (${nom}) n'est pas vert`, val(bloc, k)); }
    // (23 nov., « j'aime pas le orange ») « à faire » n'est plus orange : l'ambre du clair EST l'accent.
    if (nom === 'clair') dit(val(bloc, 'ambre') === val(bloc, 'accent'), `S2 plus d'orange (${nom}) : --n-ambre = --n-accent`, val(bloc, 'ambre'));
    COULEUR.lastIndex = 0; let m;
    while ((m = COULEUR.exec(bloc))) { const rgb = m[1] ? hex6(m[1]) : [+m[2], +m[3], +m[4]]; dit(!estBleuVif(rgb) && !estViolet(rgb), `S2 aucun jeton ${nom} n'est bleu ni violet`, m[0]); }
  }
  // S2 bis — themeMineral (les couleurs que lit le code d'avant) suit les jetons.
  const th = lire('src/themeMineral.js');
  for (const [nomTheme, acc] of [['MINERAL', '#0d6a6b'], ['MINERAL_DARK', '#7cc9ce']]) {
    const m = new RegExp('export const ' + nomTheme + '\\s*=\\s*Object\\.freeze\\(\\{([\\s\\S]*?)\\}\\);').exec(th);
    if (!dit(!!m, `S2 ${nomTheme} lisible dans themeMineral.js`)) continue;
    const a = (/\baccent\s*:\s*'(#[0-9a-fA-F]{6})'/.exec(m[1]) || [])[1];
    dit(a && a.toLowerCase() === acc, `S2 ${nomTheme}.accent vaut ${acc}`, a);
    for (const k of ['accent', 'accentTexte', 'accentSoft', 'onAccent', 's2']) { const v = (new RegExp('\\b' + k + "\\s*:\\s*'(#[0-9a-fA-F]{6})'").exec(m[1]) || [])[1]; dit(!!v && !estVert(hex6(v)), `S2 ${nomTheme}.${k} n'est pas vert (5 déc.)`, v); }
    COULEUR.lastIndex = 0; let c;
    while ((c = COULEUR.exec(m[1]))) { const rgb = c[1] ? hex6(c[1]) : [+c[2], +c[3], +c[4]]; dit(!estBleuVif(rgb), `S2 ${nomTheme} sans bleu vif`, c[0]); }
  }

  // S2 ter — (5 déc., « passe en ardoise ») les conversations : SA bulle et le bouton plein (Accepter, Envoyer) de la nuit ne sont
  // pas verts ; SA bulle tient 4,5:1 avec son texte. Le vert --mb-vert reste « envoyé ✓ » / « offre acceptée » (un état fait).
  { const mp = sansCommentaires(lire('src/messages/messages-parfaits.css'), true);
    const i0 = mp.indexOf(':root .vrm-chat-panel, :root .vrm-mb {'), bloc = i0 >= 0 ? mp.slice(i0, mp.indexOf('}', i0)) : '';
    const v = (n) => (new RegExp('--mb-' + n + '\\s*:\\s*([^;]+);').exec(bloc) || [])[1];
    for (const n of ['moi', 'plein']) { const c = couleurDe(v(n)); dit(!!c && !estVert(c), `S2 messages : --mb-${n} (sombre) n'est pas vert`, v(n)); }
    const lum = (c) => { const k = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; };
    const ctr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    for (const [f, t] of [['moi', 'sur-moi'], ['plein', 'sur-plein']]) { const a = couleurDe(v(f)), b = couleurDe(v(t)); const r = a && b ? Math.round(ctr(a, b) * 100) / 100 : 0; dit(r >= 4.5, `S2 messages : --mb-${t} sur --mb-${f} ≥ 4,5:1 (${r})`); }
    const vf = mp.match(/\.vrm-mp-accepter \{ background: var\(--mb-([a-z-]+)\)/); dit(!!vf && vf[1] === 'plein', "S2 messages : « Accepter » est le plein (--mb-plein), pas SA bulle", vf && vf[1]); }

  // S3 — l'onglet actif : l'accent, sur son voile.
  const nat = sansCommentaires(lire('src/natif/natif.css'), true);
  dit(/\.n-onglet\[aria-current="page"\]\s*\{[^}]*color:\s*var\(--n-accent\)/.test(nat), "S3 l'onglet actif est à l'accent (l'encre)");
  dit(/\.n-onglet\[aria-current="page"\]\s+\.n-onglet-icone\s*\{[^}]*background:\s*var\(--n-teinte\)/.test(nat), "S3 l'icône de l'onglet actif est posée sur le voile d'accent (--n-teinte)");

  // S5 — violet et rouge : les audits dédiés.
  if (sousAudits) for (const a of ['audit-violet.cjs', 'audit-rouge-doublon.cjs']) {
    const r = spawnSync(process.execPath, [path.join(__dirname, a)], { encoding: 'utf8' });
    dit(r.status === 0, `S5 ${a} passe`, (r.stdout + r.stderr).split('\n').filter((x) => /❌|✗/.test(x)).slice(0, 3).join(' | '));
  }
  return rouges;
}

function mutations() {
  const lire = (rel) => fs.readFileSync(path.join(RACINE, rel), 'utf8');
  const jet = lire('src/natif/jetons.css'), nat = lire('src/natif/natif.css');
  const cas = [
    ['un bleu vif dans une feuille', { 'src/natif/complements.css': lire('src/natif/complements.css') + '\n.x-mutation { color: #0068D6; }\n' }, /S1/],
    ['un bleu vif en rgb() dans un style en ligne', { 'src/mutation-vintex.jsx': "export const X = () => <b style={{ color: 'rgb(0, 113, 227)' }}/>;\n" }, /S1/],
    ['l\'accent remis au bleu', { 'src/natif/jetons.css': jet.replace('--n-accent: #000000;', '--n-accent: #0068D6;') }, /S2 --n-accent \(clair\)/],
    ['le plein remis au noir', { 'src/natif/jetons.css': jet.replace('--n-plein: #000000;', '--n-plein: #16181D;') }, /S2 le bouton plein \(clair\)/],
    ['l\'orange revenu', { 'src/natif/jetons.css': jet.replace('--n-ambre: #000000;', '--n-ambre: #874600;') }, /S2 plus d'orange/],
    ['un orange dans une feuille (S6)', { 'src/natif/complements.css': lire('src/natif/complements.css') + '\n.x-mutation-orange { color: #B25000; }\n' }, /S6/],
    ['une teinte ambre en rgba() dans un style en ligne (S6)', { 'src/mutation-vintex.jsx': "export const X = () => <b style={{ background: 'rgba(255,159,10,.14)' }}/>;\n" }, /S6/],
    ['le fond crème ambre (S6)', { 'src/natif/complements.css': lire('src/natif/complements.css') + '\n.x-mutation-orange { background: #FFF4E5; }\n' }, /S6/],
    ['l\'onglet actif en rose', { 'src/natif/natif.css': nat.replace('.n-onglet[aria-current="page"] { color: var(--n-accent);', '.n-onglet[aria-current="page"] { color: #C02D55;') }, /S3/],
    ['un titre en capitales (CSS)', { 'src/natif/complements.css': lire('src/natif/complements.css') + '\n.n-carte-titre-mutation { text-transform: uppercase; }\n' }, /S4/],
    ['un titre en capitales (JSX)', { 'src/mutation-vintex.jsx': "export const X = () => <b style={{ textTransform: 'uppercase' }}>À envoyer</b>;\n" }, /S4/],
  ];
  let ok = true;
  for (const [nom, depot, attendu] of cas) {
    const r = juger(depot, { sousAudits: false });
    const rougit = r.some((x) => attendu.test(x));
    console.log(`${rougit ? '✅' : '❌'} mutation « ${nom} » : ${rougit ? 'rougit' : 'NE ROUGIT PAS'}`);
    if (!rougit) ok = false;
  }
  return ok;
}

if (require.main === module) {
  const rouges = juger();
  for (const r of rouges.slice(0, 80)) console.log('❌ ' + r);
  if (rouges.length > 80) console.log(`… et ${rouges.length - 80} de plus`);
  let ok = rouges.length === 0;
  console.log(ok ? '✅ audit-style-vintex : gris clair étagé, accent ardoise, plus d’orange (23 nov. ; S6 : aucun orange écrit, 28 nov.), aucun bleu vif, aucun titre en capitales, ni violet ni rouge hors doublon' : `\n❌ audit-style-vintex : ${rouges.length} rouge(s)`);
  if (process.argv.includes('--mutation')) ok = mutations() && ok;
  process.exit(ok ? 0 : 1);
}
module.exports = { juger };
