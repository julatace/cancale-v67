// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — EN SOMBRE, AUCUN FOND NOIR HORS DES POP-UPS (5 déc., audit-site-3)
//  Julien (captures iPhone, mode sombre) : « ça marche que pour blanc mais en sombre ça met noir » ; décision : « noir nulle part
//  sauf pop-ups ». Le sombre de VRM est le gris de vrm.center (page #22262B, cartes #2E3339 — CLAUDE.md §3 « Palette »).
//  Des jetons hérités de « la nuit d'iOS » (#000 en page, #1C1C1E en carte) dormaient sous les règles d'aujourd'hui : dans Chromium
//  ils perdent, sur un autre moteur ou un ordre de feuilles différent ils peuvent gagner. Ils ne doivent plus exister.
//  Règle jugée, dans toutes les feuilles de src/ (commentaires retirés), dans chaque bloc dont le sélecteur vise le SOMBRE
//  (`dark`, `data-dark`) :
//    N1 aucun jeton de FOND de page ou de carte (nom en fond, bg, page, sol, aplat, carte, surface, case) n'est noir ou presque
//       (chaque canal ≤ 0x12 — #000, #0A0A0B…, ou `black`) ;
//    N2 aucun `background` / `background-color` noir ou presque, même en repli d'un `var(…)`.
//  Hors règle, NOMMÉS : les pop-ups (l'île dynamique, les cartes d'événement, la galerie, les toasts) — Julien : « sauf pop-ups » ;
//  et src/natif/styles-choix-jetons.css (les STYLES choisis : leurs surfaces neutres sont ramenées au gris par #1749, A1).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..');
const HORS = [/[\\/]natif[\\/]ile\.css$/, /[\\/]natif[\\/]galerie-pops\.css$/, /[\\/]natif[\\/]styles-choix-jetons\.css$/, /pop[-_]?evenements?\.css$/i, /toast/i];
const SEL_POP = /\.n-ile\b|\.n-pop\b|\.n-galerie\b|\.vrm-toast\b|\.n-toast\b/;
let ko = 0;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && det ? '\n   ' + det : ''}`); };

const fichiers = [];
const parcourir = (d) => { for (const e of fs.readdirSync(path.join(R, d), { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) parcourir(p); else if (/\.css$/.test(e.name)) fichiers.push(p); } };
parcourir('src');

const noir = (v) => {
  const s = String(v).trim().toLowerCase();
  if (s === 'black') return true;
  // (10 déc., décision de Julien : « le design en noir comme sur iPhone sur l'ordinateur ») LE noir du v4 — page #0B0B0D, la valeur
  // du téléphone (src/natif/v3.css `--n-v3-fond`) — est le sombre de VRM partout ; tout AUTRE noir (#000, #0A0A0B, #1C1C1E…) reste refusé.
  if (s === '#0b0b0d' || /^rgba?\(\s*11[\s,]+11[\s,]+13(?:[\s,/]+[\d.]+%?)?\s*\)$/.test(s)) return false;
  let m = /^#([0-9a-f]{3})$/.exec(s); if (m) return [...m[1]].every((c) => parseInt(c + c, 16) <= 0x12);
  m = /^#([0-9a-f]{6})$/.exec(s); if (m) return [0, 2, 4].every((i) => parseInt(m[1].slice(i, i + 2), 16) <= 0x12);
  // Un voile (transparence < 0,9 : `rgb(0 0 0 / .28)`) teinte ce qui est dessous ; ce n'est pas un fond noir.
  m = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+%?))?/.exec(s);
  if (m) { const a = m[4] == null ? 1 : /%$/.test(m[4]) ? parseFloat(m[4]) / 100 : Number(m[4]); return a >= 0.9 && [m[1], m[2], m[3]].every((x) => Number(x) <= 0x12); }
  return false;
};
const JETON_FOND = /^--[\w-]*(fond|bg|page|sol|aplat|carte|surface|case)[\w-]*$/i;
// ⚠️ EXCEPTION DATÉE ET CITÉE — 9 déc., maquettes v4 validées par Julien : page #0B0B0D, cartes #17171A, surface #202024
// (« assez sombre », « exactement comme ça » ; docs/design/maquettes-validees/v4/, docs/passation/2026-12-09-design-v4.md).
// Limitée à CES valeurs exactes, dans la seule feuille des jetons v4 (src/natif/v3.css, couche vrm-v3), dans ses blocs sombres.
// Tout autre noir (#000, #0A0A0B…, `black`, ou ces valeurs dans une autre feuille) reste interdit — `--mutation` le prouve.
const V4_FICHIER = /[\\/]natif[\\/]v3\.css$/;
const V4_VALEURS = new Set(['#0b0b0d', '#17171a', '#202024']);
const excuseV4 = (f, v) => V4_FICHIER.test(f) && V4_VALEURS.has(String(v).replace(/!important/, '').trim().toLowerCase());
function relever(lire) {
const n1 = [], n2 = [];
let blocs = 0;
for (const f of fichiers) {
  if (HORS.some((r) => r.test(f))) continue;
  const brut = lire(f);
  const s = brut.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));   // les commentaires partent, les lignes restent
  for (const m of s.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    const sel = m[1], corps = m[2];
    if (!/dark/i.test(sel) || SEL_POP.test(sel)) continue;
    blocs++;
    const ligne = s.slice(0, m.index + m[1].length).split('\n').length;
    for (const d of corps.matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)) if (JETON_FOND.test(d[1]) && noir(d[2].replace(/!important/, '')) && !excuseV4(f, d[2])) n1.push(`${f}:${ligne} ${d[1]}: ${d[2].trim()}`);
    for (const d of corps.matchAll(/background(?:-color)?\s*:\s*([^;]+)/g)) {
      const v = d[1].replace(/!important/, '').trim();
      const repli = /var\([^,()]+,\s*([^)]+)\)/.exec(v);
      if ((noir(v) && !excuseV4(f, v)) || (repli && noir(repli[1]) && !excuseV4(f, repli[1]))) n2.push(`${f}:${ligne} background: ${v}`);
    }
  }
}
return { n1, n2, blocs };
}
const lireVrai = (f) => fs.readFileSync(path.join(R, f), 'utf8');
if (process.argv.includes('--mutation')) {
  // Chaque mutation DOIT faire rougir : un autre noir dans la feuille v4, la valeur v4 dans une autre feuille, `black` en fond v4.
  const v3 = fichiers.find((f) => V4_FICHIER.test(f)), autre = fichiers.find((f) => /[\\/]natif[\\/]v4\.css$/.test(f));
  const MUT = [
    ['un autre noir (#0A0A0B) dans la feuille v4', (f, t) => (f === v3 ? t.replace(/#0B0B0D/g, '#0A0A0B') : t)],
    ['#0B0B0D posé en fond sombre dans une autre feuille', (f, t) => (f === autre ? t + '\n:root[data-theme="dark"] body .x { background: #0B0B0D; }\n' : t)],
    ['`black` en jeton de fond dans la feuille v4', (f, t) => (f === v3 ? t + '\n:root[data-theme="dark"] { --n-v3-fond-x: black; }\n' : t)],
  ];
  let ok = true;
  for (const [nom, mut] of MUT) { const r = relever((f) => mut(f, lireVrai(f))); const rouge = r.n1.length + r.n2.length > 0; console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'rouge' : 'VERT (la règle ne la voit pas)'}`); ok = ok && rouge; }
  process.exit(ok ? 0 : 1);
}
const { n1, n2, blocs } = relever(lireVrai);
dit(blocs > 50, `les blocs « sombre » des feuilles de src/ sont lus (${blocs})`);
dit(!n1.length, `N1 en sombre, aucun jeton de fond de page ou de carte n'est noir (${n1.length})`, n1.join('\n   '));
dit(!n2.length, `N2 en sombre, aucun fond posé en noir, même en repli (${n2.length})`, n2.join('\n   '));
console.log(ko ? `\n❌ audit-noir-sombre : ${ko} rouge(s)` : '\n✅ audit-noir-sombre : en sombre, le noir ne reste qu\'aux pop-ups');
process.exit(ko ? 1 : 0);
