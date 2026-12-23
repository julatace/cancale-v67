// ════════════════════════════════════════════════════════════════════════════
//  « OUVRIR DANS GOOGLE SHEETS » (22 déc., concurrents-vinted) — src/exportDonnees.js `csvSheets` / `fichierSheets` EXÉCUTÉS :
//  les MÊMES lignes que l'export (feuillesExport), séparateur « , », montant « 12,50 » ⇒ « 12.50 » (une cellule-montant seulement,
//  jamais un texte comme « Nike, 42 » ni une taille « 42,5 »… qui reste entre guillemets), « — » gardé, BOM, une feuille par
//  fichier ; et la rangée de Paramètres posée à côté de « Exporter mes données ».
//  --mutation : chaque garde affaiblie sur une COPIE doit rendre ce contrôle rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src', 'exportDonnees.js');

// Relire un CSV « , » (pour vérifier qu'il redonne les mêmes cellules).
function lireVirgule(t) {
  t = String(t).replace(/^\uFEFF/, ''); const out = []; let l = [], c = '', q = false;
  for (let i = 0; i < t.length; i++) { const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; continue; }
    if (ch === '"') q = true; else if (ch === ',') { l.push(c); c = ''; } else if (ch === '\n') { l.push(c); out.push(l); l = []; c = ''; } else if (ch !== '\r') c += ch; }
  if (c || l.length) { l.push(c); out.push(l); }
  return out;
}

async function juger(dir) {
  const M = await import(pathToFileURL(path.join(dir, 'exportDonnees.js')).href + '?t=' + Math.random());
  const pb = []; const ok = (c, m) => { if (!c) pb.push(m); };
  const releve = [['Vinted', 'compte_1', 'T1', Date.UTC(2026, 11, 3, 12), 45.5, 20, 2.1, 'Nike Air Max, 42 "neuve"', '12', null], ['Leboncoin', 'lbc', 'L1', Date.UTC(2026, 11, 4, 12), null, null, null, 'Gazelle', '', null]];
  const F = M.feuillesExport({ releve });
  const f = M.fichierSheets(F, 'ventes');
  ok(f && /^VRM-ventes-\d{4}-\d{2}-\d{2}\.csv$/.test(f.nom), 'nom du fichier');
  ok(f && f.texte.charCodeAt(0) === 0xFEFF, 'BOM absent (accents illisibles)');
  const L = f ? lireVirgule(f.texte) : [];
  const ventes = F.find((x) => x.nom === 'ventes').lignes;
  ok(L.length === ventes.length && L[0].length === ventes[0].length, 'pas les mêmes lignes que l’export');
  ok(L[1] && L[1][6] === '45.50' && L[1][7] === '20.00', `montants : ${L[1] && L[1][6]}`);
  ok(L[1] && L[1][5] === 'Nike Air Max, 42 "neuve"', 'un texte avec virgule et guillemets a été abîmé');
  ok(L[2] && L[2][6] === '', 'un montant pas su est devenu un nombre');
  const t = M.csvSheets([['Taille', 'Note'], ['42,5', 'a,b'], ['—', '1,234,56']]);
  const T = lireVirgule(t);
  ok(T[1][0] === '42.5' || T[1][0] === '42,5', 'taille');
  ok(T[1][0] === '42,5', 'une taille « 42,5 » (pas un montant à 2 décimales) a été réécrite');
  ok(T[2][0] === '—' && T[2][1] === '1,234,56', '« — » ou un texte a été réécrit');
  ok(M.fichierSheets(F, 'inconnue') === null, 'feuille inconnue : un fichier');
  ok(Array.isArray(M.FEUILLES_SHEETS) && M.FEUILLES_SHEETS.every((k) => F.some((x) => x.nom === k)), 'une feuille proposée n’existe pas dans l’export');
  return pb;
}

function cablage() {
  const pb = [];
  const r = fs.readFileSync(path.join(RACINE, 'src', 'ecrans', 'Reglages.jsx'), 'utf8');
  if (!/fichierSheets\(feuillesExport\(await sourcesExportDonnees\(\)\)/.test(r)) pb.push('Paramètres : les feuilles ne viennent pas de l’export (`feuillesExport(sourcesExportDonnees())`)');
  if (!/id:'donnees'[^\n]*\n[^\n]*\n\s*\{ id:'sheets'/.test(r)) pb.push('Paramètres : « Ouvrir dans Google Sheets » n’est pas à côté de « Exporter mes données »');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) { const t = fs.readFileSync(path.join(RACINE, 'src', 'i18n', 'langues', l, 'concurrents.js'), 'utf8'); for (const k of ['sheets.lib', 'sheets.mode', 'sheets.telecharger']) if (!t.includes(`"${k}"`)) pb.push(`${l} : ${k} absente`); }
  return pb;
}

const MUTATIONS = [
  ['séparateur point-virgule', (t) => t.replace(".map(celluleSheets).join(',')", ".map(celluleSheets).join(';')")],
  ['montant gardé à la virgule', (t) => t.replace("if (MONTANT_FR.test(s)) s = s.replace(',', '.');", '')],
  ['tout nombre à virgule réécrit', (t) => t.replace('const MONTANT_FR = /^-?\\d+,\\d{2}$/;', 'const MONTANT_FR = /^-?[\\d,]+$/;')],
  ['virgule non protégée', (t) => t.replace('return /[,"\\n\\r]/.test(s)', 'return /["\\n\\r]/.test(s)')],
  ['sans BOM', (t) => t.replace("export const csvSheets = (lignes) => '\\uFEFF' +", 'export const csvSheets = (lignes) => ')],
];

(async () => {
  const src = path.join(RACINE, 'src');
  let pb = [...await juger(src), ...cablage()];
  if (process.argv.includes('--mutation')) {
    const t0 = fs.readFileSync(SRC, 'utf8');
    for (const [nom, f] of MUTATIONS) {
      const t1 = f(t0);
      if (t1 === t0) { pb.push(`mutation « ${nom} » : rien n’a changé`); continue; }
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sheets-'));
      fs.writeFileSync(path.join(d, 'exportDonnees.js'), t1); fs.copyFileSync(path.join(src, 'dateParis.js'), path.join(d, 'dateParis.js'));
      const r = await juger(d).catch((e) => [String(e)]);
      fs.rmSync(d, { recursive: true, force: true });
      if (!r.length) pb.push(`mutation « ${nom} » : le contrôle reste vert`); else console.log(`  mutation « ${nom} » : rouge (${r[0]})`);
    }
  }
  if (pb.length) { console.error('✗ audit-export-sheets\n  - ' + pb.join('\n  - ')); process.exit(1); }
  console.log('✓ audit-export-sheets : les mêmes feuilles, au format que Google Sheets importe');
})();
