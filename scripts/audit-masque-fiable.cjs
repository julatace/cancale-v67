// LE FOND BLANC SEULEMENT QUAND L'ARTICLE ENTIER EST RECONNU (1er janv. 2027) — EXÉCUTE src/serie/masqueFiable.js sur des masques DESSINÉS, la
// double lecture (`seules`) et le rapprochement des catégories. `--mutation` : chaque garde réaffaiblie dans une copie ⇒ rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), R = path.resolve(__dirname, '..');
const esbuild = require(path.join(R, 'node_modules/esbuild'));
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
function charger(f, mut) { let s = lire(f); if (mut) { if (!s.includes(mut[0])) throw new Error('mutation introuvable : ' + mut[0]); s = s.replace(mut[0], mut[1]); }
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mf-')), o = path.join(d, 'x.cjs');
  esbuild.buildSync({ stdin: { contents: s, resolveDir: path.dirname(path.join(R, f)), loader: 'js' }, bundle: true, format: 'cjs', outfile: o, logLevel: 'silent' }); return require(o); }
const W = 300, H = 400, dessin = (f) => { const m = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) m[y * W + x] = f(x / W, y / H); return m; };
const boite = (a, b, c, d) => (x, y) => +(x > a && x < b && y > c && y < d);
const ou = (...l) => (x, y) => Math.max(...l.map((f) => f(x, y)));
function controles({ mut = null, sansBruit = false } = {}) {
  let ko = 0; const dit = (c, t, d = '') => { if (!c) ko++; if (!sansBruit) console.log((c ? '✅ ' : '❌ ') + t + (c ? '' : ' — ' + d)); };
  const F = charger('src/serie/masqueFiable.js', mut && mut[0] === 'F' ? mut.slice(1) : null), A = charger('src/publier/autonomie.js', mut && mut[0] === 'A' ? mut.slice(1) : null), C = charger('src/publier/categorieIA.js');
  const j = (f) => F.jugerMasque(dessin(f), W, H);
  const oui = { 'une veste à plat': boite(0.15, 0.85, 0.08, 0.92), 'une paire de chaussures séparées': ou(boite(0.08, 0.45, 0.3, 0.8), boite(0.55, 0.92, 0.3, 0.8)), 'une chaussure avec de la place autour (10 %)': (x, y) => +(Math.hypot((x - 0.5) / 0.26, (y - 0.55) / 0.12) < 1), 'un article qui touche UN bord': boite(0.3, 0.6, 0.2, 1) };
  const non = { 'un mètre en travers': boite(0.45, 0.55, 0, 1), 'des doigts dans un coin': boite(0, 0.35, 0.6, 1), 'un petit logo rond': (x, y) => +(Math.hypot((x - 0.5) / 0.1, (y - 0.5) / 0.08) < 1), 'un logo seul': boite(0.4, 0.6, 0.45, 0.5), 'une étiquette nette sur le tissu': boite(0.33, 0.66, 0.35, 0.65), 'un petit reste au bord': (x, y) => +(Math.hypot((x - 0.1) / 0.3, (y - 0.5) / 0.15) < 1), 'un tissu coupé par deux bords': boite(0, 0.7, 0.3, 1), 'trois morceaux': ou(boite(0.1, 0.35, 0.1, 0.9), boite(0.4, 0.6, 0.1, 0.9), boite(0.65, 0.9, 0.1, 0.9)), 'un masque flou': (x, y) => 0.55 * boite(0.1, 0.9, 0.1, 0.9)(x, y), 'toute la photo': () => 1, 'presque toute la photo': boite(0.012, 0.988, 0.01, 0.99), 'un petit objet baveux': (x, y) => Math.max(0, Math.min(1, 1.6 - 1.2 * Math.hypot((x - 0.5) / 0.22, (y - 0.5) / 0.15))), 'rien': () => 0 };
  for (const [k, f] of Object.entries(oui)) { const r = j(f); dit(r.ok, `M1 ${k} : détouré`, JSON.stringify(r)); }
  for (const [k, f] of Object.entries(non)) { const r = j(f); dit(!r.ok, `M2 ${k} : la photo d'origine reste`, JSON.stringify(r)); }
  const s = F.sansTaches(dessin(ou(boite(0.15, 0.8, 0.1, 0.9), boite(0.93, 0.96, 0.4, 0.44))), W, H);
  dit(s[Math.round(0.42 * H) * W + Math.round(0.945 * W)] === 0 && s[Math.round(0.5 * H) * W + Math.round(0.5 * W)] === 1, 'M3 une petite tache isolée s’efface, l’article reste');
  for (const [f, fn] of [['src/studioPhoto.js', 'rendreSurFond(m.im'], ['src/serie/traitement.js', 'poserSurFond(new']]) { const t = lire(f), a = t.indexOf('!jugerMasque(m.masque'); dit(a > 0 && a < t.indexOf(fn), `M4 ${f} juge le masque AVANT de poser le fond`); }
  const p = A.planAnnonce({ lectures: { categorie: { ia: 'Hommes > Vestes' }, marque: { ia: 'Nike', regles: ['Puma'] }, taille: {} } });
  dit(p.seules && p.seules.categorie === 'Hommes > Vestes' && p.doutes.includes('categorie') && !p.pret, 'L1 lue par l’IA seule : posée « à vérifier », jamais sûre', JSON.stringify(p));
  dit(p.seules && !('marque' in p.seules) && !('taille' in p.seules), 'L2 deux lectures contraires, ou rien : rien n’est posé', JSON.stringify(p.seules));
  const l = [{ id: 1, chemin: 'Hommes > Vêtements > Manteaux et vestes > Doudounes' }, { id: 2, chemin: 'Femmes > Vêtements > Manteaux et vestes > Doudounes' }];
  const c = C.categorieVersArbre(l, 'Hommes > Manteaux et vestes > Doudoune'); dit(c && c.id === '1' && !c.exact, 'C1 singulier = pluriel, le bon rayon, à vérifier', JSON.stringify(c));
  dit(C.categorieVersArbre(l, 'Doudoune') === null, 'C2 deux rayons possibles : rien (jamais deviné)');
  return ko;
}
const MUT = [['F', 'couverture < s.couvertureMin', 'false'], ['F', 'petit: 0.18', 'petit: 0'], ['F', 'couvertureMin: 0.05', 'couvertureMin: 0.18'], ['F', 'rect > s.petitRect', 'false'], ['F', 'flou > s.flou', 'false'], ['F', 'dominant < s.dominant', 'false'], ['F', 'coupe >= s.bords ||', 'false && '], ['F', 'couverture > s.couvertureMax', 'false'], ['F', '< max * 0.05', '< 0'], ['A', "vi && !lr.length ? vi", "vi ? vi"]];
let ko = controles();
if (process.argv.includes('--mutation')) for (const m of MUT) { const r = controles({ mut: m, sansBruit: true }); if (!r) ko++; console.log((r ? '✅ mutation vue : ' : '❌ mutation PAS vue : ') + m[1]); }
console.log(ko ? `${ko} rouge(s)` : 'tout est vert'); process.exit(ko ? 1 : 0);
