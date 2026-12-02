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
//   D4  typographie (taille, graisse, interligne), rayons (--n-r-*) et mesures
//       (--n-*) de l'en-tête sont égaux aux jetons.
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
    const j = clair[nomJ];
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
  return fautes;
}

function mutations(md, css) {
  const cas = [
    ['le fond clair d\'avant (#F2F2F7)', md.replace('  fond: "#FFFFFF"', '  fond: "#F2F2F7"'), css, /D2 « fond »/],
    ['l\'accent bleu d\'avant', md.replace('  accent: "#000000"', '  accent: "#0071E3"'), css, /D2 « accent »/],
    ['la nuit noire d\'avant', md.replace('  sombre-fond: "#22262B"', '  sombre-fond: "#000000"'), css, /D2 « sombre-fond »/],
    ['la carte sombre manquante', md.replace(/^ {2}sombre-carte: .*\n/m, ''), css, /D1 .*sombre-carte/],
    ['une couleur inventée', md.replace('colors:\n', 'colors:\n  bleu-action: "#0071E3"\n'), css, /D2 « bleu-action »/],
    ['un jeton changé sans DESIGN.md', md, css.replace('--n-accent: #5BD68F;', '--n-accent: #0A84FF;'), /D2 « sombre-accent »/],
    ['le tableau qui ment', md.replace('| `--n-carte` | `#F3F3F3`', '| `--n-carte` | `#FFFFFF`'), css, /D3 .*--n-carte clair/],
    ['une taille de titre fausse', md.replace('fontSize: "22px"', 'fontSize: "34px"'), css, /D4 « grand » taille/],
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
module.exports = { verifier, blocJetons, enTete };
