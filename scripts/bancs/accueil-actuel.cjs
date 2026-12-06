// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « LES IMAGES DE L'ACCUEIL SONT CELLES DE L'APP ACTUELLE » (5 déc. 2026, chantier accueil-gris)
//  Julien (5 déc.) : l'accueil était « bloqué à l'ancienne version, c'est moche et ça ne montre même pas le vrai VRM actuel ».
//  Une image d'une ancienne version se reconnaît à son FOND : le design actuel est le gris foncé de Ma journée (#22262B) la
//  nuit, l'ancien était noir, bleu nuit, ou #33393C. Pour chaque image de nuit de public/accueil/ (`*-sombre.webp`) et pour
//  l'image de partage (public/og-vrm.jpg), le banc mesure LA COULEUR DE FOND DE LA PAGE : la couleur la plus fréquente sur les
//  deux MARGES (bande de 1 % à gauche et à droite, entre 15 % et 85 % de la hauteur : ni la barre du haut ni celle du bas, et
//  jamais les cartes, qui laissent 16 px de page de chaque côté), arrondie à 2 près, marge par marge ; l'une des deux au moins
//  (à l'ordinateur, la gauche est la colonne de navigation) doit être #22262B à ±6 par canal. Une image d'avant le design actuel échoue.
//  Pas de navigateur : les PIXELS des fichiers servis, lus par ImageMagick.
//  `ACCUEIL_DIR=<dossier>` : juger les images d'un autre arbre (celles de main : rouge voulu). `SEUIL=6`.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const { execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..', '..');
const ACC = process.env.ACCUEIL_DIR ? path.resolve(process.env.ACCUEIL_DIR) : path.join(RACINE, 'public', 'accueil');
const OG = path.join(path.dirname(ACC), 'og-vrm.jpg');
const GRIS = [0x22, 0x26, 0x2B], SEUIL = Number(process.env.SEUIL || 6);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '  ✅' : '  ❌'} ${m}${d ? ' — ' + d : ''}`); };

// La couleur de la page : la plus fréquente sur les deux marges, chaque canal arrondi à 2 près.
function fond(f, gravite) {
  const txt = execFileSync('convert', [f, '-alpha', 'off', '-gravity', 'center', '-crop', '100%x70%+0+0', '+repage', '-gravity', gravite, '-crop', '1%x100%+0+0', '+repage', '-depth', '8', 'txt:-'], { maxBuffer: 64 * 1024 * 1024 }).toString();
  const n = new Map();
  for (const l of txt.split('\n')) {
    const m = /:\s*\((\d+),(\d+),(\d+)/.exec(l); if (!m) continue;
    const k = [m[1], m[2], m[3]].map((v) => Math.round(Number(v) / 2) * 2).join(',');
    n.set(k, (n.get(k) || 0) + 1);
  }
  const [k, c] = [...n.entries()].sort((x, y) => y[1] - x[1])[0] || ['0,0,0', 0];
  const tot = [...n.values()].reduce((x, y) => x + y, 0) || 1;
  return { rgb: k.split(',').map(Number), part: Math.round((c / tot) * 100) };
}
const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();

const sombres = fs.readdirSync(ACC).filter((f) => /-sombre\.webp$/.test(f)).sort();
dit(sombres.length >= 5, `les images de nuit de l'accueil sont là (${sombres.length})`, sombres.join(', '));
for (const f of [...sombres.map((x) => path.join(ACC, x)), OG]) {
  if (!fs.existsSync(f)) { dit(false, `${path.basename(f)} : présente`); continue; }
  const marges = ['west', 'east'].map((g) => fond(f, g));
  const gris = marges.find((m) => m.rgb.every((v, i) => Math.abs(v - GRIS[i]) <= SEUIL));
  const dite = marges.map((m) => `${hex(m.rgb)} (${m.part} %)`).join(' · ');
  dit(!!gris, `${path.basename(f)} : marges ${dite} — le gris de Ma journée #22262B à ±${SEUIL}`, gris ? '' : 'image d’avant le design actuel : à refaire (node scripts/accueil-captures.cjs, puis accueil-og.cjs)');
}
console.log(ko ? `\n❌ accueil-actuel : ${ko} rouge(s) sur ${ok + ko}` : `\n✅ accueil-actuel : ${ok} contrôles`);
process.exit(ko ? 1 : 0);
