#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// audit-design-md — DESIGN.md (racine) dit-il les VRAIS jetons de l'app ?
// (1er déc. 2026, lot design-md) Le DESIGN.md du 13 nov. décrivait un style abandonné
// (accent bleu #0071E3, fond #F2F2F7, nuit noire) alors que l'app suivait
// src/natif/jetons.css (décision du 26 nov.). Cet audit rend la dérive impossible :
//   D1  l'en-tête YAML existe et porte au moins fond, carte, encre, accent, plein,
//       en clair (« fond ») ET en sombre (« sombre-fond ») ;
//   D2  chaque couleur de l'en-tête est ÉGALE au jeton --n-<clé> du clair (:root)
//       ou, pour « sombre-<clé> », de :root[data-theme="dark"] — une clé sans jeton
//       est une valeur inventée, rouge aussi ;
//   D3  le tableau « Couleur » du texte (lignes `--n-x` | clair | sombre) dit les
//       mêmes valeurs que les jetons ;
//   D4  typographie (taille, graisse, interligne, approche --n-ap-*, et la variante
//       `media:` lue dans le `@media … { :root { … } }` de jetons.css), rayons (--n-r-*)
//       et mesures (--n-*) de l'en-tête sont égaux aux jetons ;
//   D5  (1er déc. 2026, typo-15, Julien : « Passe à 15 px ») L'ÉCHELLE elle-même :
//       corps 15 px ; 6 à 8 tailles distinctes (hors --n-t-onglet) ; deux marches
//       voisines entre ×1,05 et ×1,35 ; interlignes pairs et ≥ 1,15 × la taille ;
//       approche négative sur --n-ap-grand et --n-ap-affiche ; un titre d'écran
//       propre à l'ordinateur (@media min-width 1024) plus petit que celui du téléphone ;
//   D6  le tableau « Typographie » du texte (`--n-t-x` | taille / interligne | graisse)
//       dit les mêmes valeurs que les jetons.
// La seule source de vérité reste jetons.css : on change le jeton, puis DESIGN.md.
//   node scripts/audit-design-md.cjs [--design <fichier>] [--mutation]
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');

const RACINE = path.join(__dirname, '..');
const lire = (r) => fs.readFileSync(path.join(RACINE, r), 'utf8');
const OBLIGATOIRES = ['fond', 'carte', 'encre', 'accent', 'plein'];

function blocJetons(css, selecteur) {
  const sans = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const re = new RegExp('(^|[\\s{}])' + selecteur.replace(/[[\]().*+?^$|\\]/g, '\\$&') + '\\s*\\{', 'g');
  const m = re.exec(sans);
  if (!m) return null;
  const debut = m.index + m[0].length;
  const fin = sans.indexOf('}', debut);
  const jetons = {};
  for (const d of sans.slice(debut, fin).split(';')) {
    const mm = d.match(/^\s*--n-([a-z0-9-]+)\s*:\s*([\s\S]+?)\s*$/i);
    if (mm) jetons[mm[1]] = mm[2].replace(/\s+/g, ' ');
  }
  return jetons;
}

// Les jetons --n-* posés dans `@media <requete> { :root { … } }` (ex. le titre d'écran de l'ordinateur).
function blocMedia(css, requete) {
  const sans = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const i = sans.indexOf('@media ' + requete);
  if (i < 0) return null;
  const m = sans.slice(i).match(/^@media[^{]*\{\s*:root\s*\{([^}]*)\}/);
  if (!m) return null;
  const jetons = {};
  for (const d of m[1].split(';')) {
    const mm = d.match(/^\s*--n-([a-z0-9-]+)\s*:\s*([\s\S]+?)\s*$/i);
    if (mm) jetons[mm[1]] = mm[2].replace(/\s+/g, ' ');
  }
  return jetons;
}
const FONTE = /^(\d+)\s+([\d.]+)px\/([\d.]+)px/;

function verifierEchelle(clair, css) {
  const fautes = [];
  const t = {};
  for (const [k, v] of Object.entries(clair)) {
    if (!k.startsWith('t-')) continue;
    const m = String(v).match(FONTE);
    if (m) t[k] = { poids: +m[1], taille: +m[2], ligne: +m[3] };
  }
  if (!t['t-corps'] || t['t-corps'].taille !== 15) fautes.push(`D5 le corps (--n-t-corps) doit faire 15 px, il fait ${t['t-corps'] ? t['t-corps'].taille : '?'} px`);
  const tailles = [...new Set(Object.entries(t).filter(([k]) => k !== 't-onglet').map(([, x]) => x.taille))].sort((a, b) => a - b);
  const ordi = blocMedia(css, '(min-width: 1024px)') || {};
  const go = String(ordi['t-grand'] || '').match(FONTE);
  if (go) tailles.push(+go[2]);
  const ech = [...new Set(tailles)].sort((a, b) => a - b);
  if (ech.length < 6 || ech.length > 8) fautes.push(`D5 l'échelle compte ${ech.length} tailles (${ech.join(' · ')}) : 6 à 8 attendues`);
  for (let i = 1; i < ech.length; i++) {
    const r = ech[i] / ech[i - 1];
    if (r < 1.05 || r > 1.35) fautes.push(`D5 marche ${ech[i - 1]} → ${ech[i]} : ×${r.toFixed(2)} (hors ×1,05–×1,35)`);
  }
  for (const [k, x] of Object.entries(t)) {
    if (x.ligne % 2 !== 0) fautes.push(`D5 --n-${k} : interligne ${x.ligne} impair (pas de 2)`);
    if (k !== 't-onglet' && x.ligne < x.taille * 1.15) fautes.push(`D5 --n-${k} : interligne ${x.ligne} < 1,15 × ${x.taille}`);
  }
  for (const k of ['ap-grand', 'ap-affiche']) if (!(parseFloat(clair[k]) < 0)) fautes.push(`D5 --n-${k} doit être négatif (approche serrée en grand), il vaut ${clair[k]}`);
  if (!go) fautes.push('D5 aucun --n-t-grand propre à l\'ordinateur (@media (min-width: 1024px) { :root { … } })');
  else if (t['t-grand'] && +go[2] >= t['t-grand'].taille) fautes.push(`D5 le titre de l'ordinateur (${go[2]}) doit être plus petit que celui du téléphone (${t['t-grand'].taille})`);
  return fautes;
}

function enTete(md) {
  const m = md.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return null;
  const sections = {};
  let courant = null;
  for (const ligne of m[1].split('\n')) {
    if (/^\s*#/.test(ligne) || !ligne.trim()) continue;
    const haut = ligne.match(/^([a-z-]+):\s*(.*)$/i);
    if (haut) { courant = haut[1]; sections[courant] = haut[2] ? haut[2] : {}; continue; }
    const sous = ligne.match(/^ {2}([a-z0-9-]+):\s*(.+)$/i);
    if (sous && courant && typeof sections[courant] === 'object') sections[courant][sous[1]] = sous[2].trim();
  }
  return sections;
}

const norm = (v) => String(v).trim().replace(/^["']|["']$/g, '').toLowerCase();
const hex = (v) => { const m = String(v).match(/#[0-9a-f]{3,8}\b/i); return m ? m[0].toLowerCase() : null; };
function champ(inline, nom) {
  const m = String(inline).match(new RegExp(nom + ':\\s*("[^"]*"|[^,}]+)'));
  return m ? norm(m[1]) : null;
}

function verifier(md, css) {
  const fautes = [];
  const clair = blocJetons(css, ':root');
  const sombre = blocJetons(css, ':root[data-theme="dark"]');
  if (!clair || !sombre) return ['jetons.css : bloc :root ou :root[data-theme="dark"] introuvable'];
  const tete = enTete(md);
  if (!tete) return ['D1 DESIGN.md n\'a pas d\'en-tête YAML (--- … ---)'];
  const couleurs = typeof tete.colors === 'object' ? tete.colors : {};
  for (const c of OBLIGATOIRES) {
    if (!(c in couleurs)) fautes.push(`D1 couleur « ${c} » (clair) absente de l'en-tête`);
    if (!(`sombre-${c}` in couleurs)) fautes.push(`D1 couleur « sombre-${c} » absente de l'en-tête`);
  }
  for (const [cle, val] of Object.entries(couleurs)) {
    const nuit = cle.startsWith('sombre-');
    const nom = nuit ? cle.slice(7) : cle;
    const jeton = (nuit ? sombre : clair)[nom];
    if (jeton == null) { fautes.push(`D2 « ${cle} » : aucun jeton --n-${nom} ${nuit ? 'en sombre' : 'en clair'} (valeur inventée ?)`); continue; }
    if (norm(val) !== norm(jeton)) fautes.push(`D2 « ${cle} » = ${norm(val)} mais jetons.css dit --n-${nom}: ${jeton}`);
  }
  // D3 — le tableau du texte
  const corps = md.replace(/^---\n[\s\S]*?\n---/, '');
  for (const ligne of corps.split('\n')) {
    const cel = ligne.split('|').map((s) => s.trim());
    if (cel.length < 6) continue;
    const j = cel[2].match(/^`--n-([a-z0-9-]+)`/);
    if (!j) continue;
    const nom = j[1];
    const hc = hex(cel[3]); const hs = hex(cel[4]);
    if (hc && hex(clair[nom] || '') !== hc) fautes.push(`D3 tableau : --n-${nom} clair écrit ${hc}, jetons.css ${clair[nom]}`);
    if (hs && hex(sombre[nom] || '') !== hs) fautes.push(`D3 tableau : --n-${nom} sombre écrit ${hs}, jetons.css ${sombre[nom]}`);
  }
  // D4 — typographie, rayons, mesures
  for (const [cle, val] of Object.entries(typeof tete.typography === 'object' ? tete.typography : {})) {
    const nomJ = (champ(val, 'jeton') || `--n-t-${cle}`).replace(/^--n-/, '');
    const media = champ(val, 'media');
    const j = (media ? (blocMedia(css, media) || {}) : clair)[nomJ];
    const ap = champ(val, 'letterSpacing');
    if (ap != null) {
      const nomAp = nomJ.replace(/^t-/, 'ap-');
      if (clair[nomAp] == null) fautes.push(`D4 « ${cle} » approche ${ap} : aucun jeton --n-${nomAp}`);
      else if (norm(clair[nomAp]) !== ap) fautes.push(`D4 « ${cle} » approche ${ap} ≠ --n-${nomAp}: ${clair[nomAp]}`);
    }
    const m = j && j.match(/^(\d+)\s+([\d.]+px)\/([\d.]+px)/);
    if (!m) { fautes.push(`D4 typographie « ${cle} » : jeton --n-${nomJ} introuvable`); continue; }
    if (champ(val, 'fontWeight') !== m[1]) fautes.push(`D4 « ${cle} » graisse ${champ(val, 'fontWeight')} ≠ ${m[1]}`);
    if (champ(val, 'fontSize') !== m[2]) fautes.push(`D4 « ${cle} » taille ${champ(val, 'fontSize')} ≠ ${m[2]}`);
    if (champ(val, 'lineHeight') !== m[3]) fautes.push(`D4 « ${cle} » interligne ${champ(val, 'lineHeight')} ≠ ${m[3]}`);
  }
  for (const [sec, pre] of [['rounded', 'r-'], ['spacing', '']]) {
    for (const [cle, val] of Object.entries(typeof tete[sec] === 'object' ? tete[sec] : {})) {
      const j = clair[pre + cle];
      if (j == null) fautes.push(`D4 ${sec} « ${cle} » : aucun jeton --n-${pre}${cle}`);
      else if (norm(val) !== norm(j)) fautes.push(`D4 ${sec} « ${cle} » = ${norm(val)} mais --n-${pre}${cle}: ${j}`);
    }
  }
  // D5 — l'échelle
  fautes.push(...verifierEchelle(clair, css));
  // D6 — le tableau « Typographie » du texte
  const ordi = blocMedia(css, '(min-width: 1024px)') || {};
  for (const ligne of corps.split('\n')) {
    const cel = ligne.split('|').map((x) => x.trim());
    if (cel.length < 5) continue;
    const j = cel[1].match(/^`--n-(t-[a-z0-9-]+)`/);
    const tl = cel[2] && cel[2].match(/^([\d,.]+)\s*\/\s*([\d,.]+)$/);
    if (!j || !tl) continue;
    const src = /1024/.test(cel[1]) ? ordi : clair;
    const m = String(src[j[1]] || '').match(FONTE);
    const taille = tl[1].replace(',', '.'); const inter = tl[2].replace(',', '.');
    if (!m) { fautes.push(`D6 tableau : --n-${j[1]} introuvable dans jetons.css`); continue; }
    if (m[2] !== taille || m[3] !== inter) fautes.push(`D6 tableau : --n-${j[1]} écrit ${taille} / ${inter}, jetons.css ${m[2]} / ${m[3]}`);
    if (/^\d{3}$/.test(cel[3]) && cel[3] !== m[1]) fautes.push(`D6 tableau : --n-${j[1]} graisse ${cel[3]}, jetons.css ${m[1]}`);
  }
  return fautes;
}

function mutations(md, css) {
  const cas = [
    ['le fond clair d\'avant (#F2F2F7)', md.replace('  fond: "#FFFFFF"', '  fond: "#F2F2F7"'), css, /D2 « fond »/],
    ['l\'accent bleu d\'avant', md.replace('  accent: "#000000"', '  accent: "#0071E3"'), css, /D2 « accent »/],
    ['la nuit graphite d\'avant', md.replace('  sombre-fond: "#000000"', '  sombre-fond: "#141619"'), css, /D2 « sombre-fond »/],
    ['la carte sombre manquante', md.replace(/^ {2}sombre-carte: .*\n/m, ''), css, /D1 .*sombre-carte/],
    ['une couleur inventée', md.replace('colors:\n', 'colors:\n  bleu-action: "#0071E3"\n'), css, /D2 « bleu-action »/],
    ['un jeton changé sans DESIGN.md', md, css.replace('--n-accent: #F5F6F7;', '--n-accent: #0A84FF;'), /D2 « sombre-accent »/],
    ['le tableau qui ment', md.replace('| `--n-carte` | `#F3F3F3`', '| `--n-carte` | `#FFFFFF`'), css, /D3 .*--n-carte clair/],
    ['une taille de titre fausse', md.replace('jeton: "--n-t-grand", fontSize: "34px"', 'jeton: "--n-t-grand", fontSize: "22px"'), css, /D4 « grand » taille/],
    ['le corps 14 d\'avant', md, css.replace('--n-t-corps: 400 15px/22px', '--n-t-corps: 400 14px/20px'), /D5 le corps/],
    ['un interligne impair', md, css.replace('--n-t-second: 400 13px/18px', '--n-t-second: 400 13px/19px'), /D5 .*impair/],
    ['une marche trop haute (titre 40)', md, css.replace('--n-t-affiche: 700 34px/40px', '--n-t-affiche: 700 48px/52px'), /D5 marche/],
    ['l\'approche positive en grand', md, css.replace('--n-ap-grand: -0.03em', '--n-ap-grand: 0.01em'), /D5 --n-ap-grand/],
    ['plus de titre d\'ordinateur', md, css.replace('@media (min-width: 1024px) {\n    :root { --n-t-grand: 700 28px/34px var(--n-police); }\n  }', ''), /D5 aucun --n-t-grand/],
    ['le titre d\'ordinateur faux dans l\'en-tête', md.replace('media: "(min-width: 1024px)", fontSize: "28px"', 'media: "(min-width: 1024px)", fontSize: "22px"'), css, /D4 « grand-ordi » taille/],
    ['l\'approche fausse dans l\'en-tête', md.replace('lineHeight: "40px", letterSpacing: "-0.03em"', 'lineHeight: "40px", letterSpacing: "-0.05em"'), css, /D4 « grand » approche/],
    ['le tableau typographique qui ment', md.replace('| `--n-t-corps` (`-fort` 600) | 15 / 22 |', '| `--n-t-corps` (`-fort` 600) | 14 / 20 |'), css, /D6 .*--n-t-corps/],
    ['un rayon de carte faux', md.replace('  carte: "12px"', '  carte: "20px"'), css, /D4 rounded « carte »/],
    ['plus d\'en-tête', md.replace(/^---\n[\s\S]*?\n---\n/, ''), css, /D1/],
  ];
  let ok = true;
  for (const [nom, m, c, attendu] of cas) {
    if (m === md && c === css) { console.log(`❌ mutation « ${nom} » : le texte à muter est introuvable`); ok = false; continue; }
    const f = verifier(m, c);
    const rougit = f.some((x) => attendu.test(x));
    console.log(`${rougit ? '✅' : '❌'} mutation « ${nom} » : ${rougit ? 'rougit' : 'NE ROUGIT PAS'}`);
    ok = ok && rougit;
  }
  return ok;
}

if (require.main === module) {
  const i = process.argv.indexOf('--design');
  const fichierMd = i > 0 ? path.resolve(process.argv[i + 1]) : path.join(RACINE, 'DESIGN.md');
  const md = fs.readFileSync(fichierMd, 'utf8');
  const css = lire('src/natif/jetons.css');
  const fautes = verifier(md, css);
  for (const f of fautes) console.log('❌ ' + f);
  let ok = fautes.length === 0;
  console.log(ok ? `✅ DESIGN.md = jetons.css (${Object.keys(enTete(md).colors || {}).length} couleurs, typographie, rayons, mesures)` : `❌ ${fautes.length} écart(s) entre ${path.relative(RACINE, fichierMd)} et src/natif/jetons.css`);
  if (process.argv.includes('--mutation')) ok = mutations(md, css) && ok;
  process.exit(ok ? 0 : 1);
}
module.exports = { verifier, blocJetons, blocMedia, enTete, verifierEchelle };
